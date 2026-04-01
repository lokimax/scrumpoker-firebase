import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BackendService } from '../services/backend.service';
import { Subscription } from 'rxjs';
import { ThemeService } from '../services/theme.service';

@Component({
  selector: 'app-room-session',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './room-session.component.html',
  styleUrl: './room-session.component.scss'
})
export class RoomSessionComponent implements OnInit, OnDestroy {
  roomId: string = '';
  poName: string = '';
  isPO: boolean = false;
  roomData: any = null;
  eventSub?: Subscription;
  
  // PO Controls
  newTicketTitle: string = '';
  newTicketDesc: string = '';
  teamFinalEstimates: Record<string, string | number> = {};
  showLeaderboard: boolean = false;
  showPoLogin: boolean = false;
  poLoginPass: string = '';
  showPoLoginPass: boolean = false;
  
  // Participant Controls
  participantName: string = '';
  participantTeam: string = '';
  hasJoined: boolean = false;
  myParticipantId: string = '';
  myEstimate: any = null;
  
  // History
  selectedHistoryTicket: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private backend: BackendService,
    public themeService: ThemeService
  ) {}

  ngOnInit(): void {
    this.roomId = this.route.snapshot.paramMap.get('id') || '';
    if (!this.roomId) {
      this.router.navigate(['/']);
      return;
    }

    // Check if PO (first token, then legacy sessionStorage)
    const token = localStorage.getItem('scrum_po_token_' + this.roomId);
    if (token) {
        this.isPO = true;
        this.poName = sessionStorage.getItem('scrum_po_name') || 'Product Owner';
        this.hasJoined = true; // Auto join as PO
    } else {
        const storedRoom = sessionStorage.getItem('scrum_po_room');
        if (storedRoom === this.roomId) {
            this.isPO = true;
            this.poName = sessionStorage.getItem('scrum_po_name') || 'PO';
            this.hasJoined = true;
        } else {
            // Try to restore participant session if they refresh the page
            const storedParticipant = sessionStorage.getItem('scrum_participant_id');
            const storedParticipantRoom = sessionStorage.getItem('scrum_participant_room');
            if (storedParticipant && storedParticipantRoom === this.roomId) {
                this.myParticipantId = storedParticipant;
                this.hasJoined = true;
            }
        }
    }

    this.connectSSE();
  }

  ngOnDestroy(): void {
    if (this.eventSub) {
      this.eventSub.unsubscribe();
    }
  }

  connectSSE() {
    this.eventSub = this.backend.getRoomEvents(this.roomId).subscribe({
      next: (data) => {
        this.roomData = data;
        this.updateBoardState();
      },
      error: (err) => {
        console.error('Firestore Connection Error:', err);
        const detailedError = err.message || 'Unbekannter Fehler';
        alert(`Verbindung unterbrochen: ${detailedError}\n\nDu wirst auf die Startseite weitergeleitet.`);
        this.router.navigate(['/']);
      }
    });
  }

  updateBoardState() {
    // Restore my estimate state if it was reset
    if (!this.isPO && this.hasJoined && this.myParticipantId && this.roomData?.participants) {
        const me = this.roomData.participants.find((p:any) => p.id === this.myParticipantId);
        if (me) {
            this.myEstimate = me.estimate;
        }
    }
  }

  joinRoom() {
    if (!this.participantName.trim()) return;

    this.backend.joinRoom(this.roomId, this.participantName, this.participantTeam).subscribe({
      next: (res) => {
        this.myParticipantId = res.participantId;
        this.hasJoined = true;
        sessionStorage.setItem('scrum_participant_id', this.myParticipantId);
        sessionStorage.setItem('scrum_participant_room', this.roomId);
      },
      error: (err) => {
        console.error('Failed to join:', err);
        alert('Konnte den Raum nicht betreten.');
      }
    });
  }

  submitPoLogin() {
      if (!this.poLoginPass) return;
      this.backend.poLogin(this.roomId, this.poLoginPass).subscribe({
          next: (res) => {
              this.isPO = true;
              this.hasJoined = true;
              localStorage.setItem('scrum_po_token_' + this.roomId, res.poToken);
              this.showPoLogin = false;
              this.showNotification('Erfolgreich als Product Owner angemeldet!', 'success');
          },
          error: (err) => {
              this.showNotification('Falsches Kennwort. Zugriff verweigert.', 'danger');
          }
      });
  }

  notificationMsg: string | null = null;
  notificationType: 'danger' | 'success' | 'info' | 'warning' = 'info';

  showNotification(msg: string, type: 'danger' | 'success' | 'info' | 'warning' = 'info') {
      this.notificationMsg = msg;
      this.notificationType = type;
      setTimeout(() => this.notificationMsg = null, 4000);
  }

  toggleHistoryTicket(ticket: any) {
      if (this.selectedHistoryTicket === ticket) {
          this.selectedHistoryTicket = null;
      } else {
          this.selectedHistoryTicket = ticket;
      }
  }

  // PO Actions
  startNewTicket() {
    if (!this.newTicketTitle.trim()) {
        this.showNotification("Bitte zumindest einen Titel eingeben.", "warning");
        return;
    }
    this.backend.submitTicket(this.roomId, this.newTicketTitle, this.newTicketDesc, this.selectedBacklogId || undefined).subscribe(() => {
        this.showNotification("Ticket erfolgreich in Schätzung gegeben!", "success");
    });
    this.newTicketTitle = '';
    this.newTicketDesc = '';
    this.selectedBacklogId = null;
    this.teamFinalEstimates = {}; // reset final estimates
  }

  addToBacklog() {
    if (!this.newTicketTitle.trim()) {
        this.showNotification("Bitte zumindest einen Titel eingeben.", "warning");
        return;
    }
    this.backend.addToBacklog(this.roomId, this.newTicketTitle, this.newTicketDesc).subscribe(() => {
        this.showNotification("Ticket ins Backlog verschoben", "info");
    });
    this.newTicketTitle = '';
    this.newTicketDesc = '';
    this.selectedBacklogId = null;
  }

  selectedBacklogId: string | null = null;
  
  startTicketFromBacklog(ticket: any) {
    this.newTicketTitle = ticket.title;
    this.newTicketDesc = ticket.description || '';
    this.selectedBacklogId = ticket.id;
    this.showNotification("Ticket ausgewählt: Du kannst es jetzt schätzen lassen.", "info");
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  
  removeTicketFromBacklog(ticketId: string) {
    this.backend.removeFromBacklog(this.roomId, ticketId).subscribe();
  }

  reEstimateTicket(ticket: any) {
      this.showNotification("Ticket wird neu geschätzt. Die alte finale Schätzung bleibt im Archiv.", "info");
      this.backend.submitTicket(this.roomId, ticket.title, ticket.description).subscribe();
  }

  reveal() {
    this.backend.revealEstimates(this.roomId).subscribe();
  }

  finalize() {
      // Validate all teams have estimates
      const teams = this.teamsToEstimate;
      const missing = teams.find(t => !this.teamFinalEstimates[t]);
      if (missing) {
          this.showNotification(`Bitte für alle Teams (${missing}) eine Schätzung abgeben.`, "warning");
          return;
      }
      this.backend.finalizeEstimate(this.roomId, this.teamFinalEstimates).subscribe();
  }
  
  get teamsToEstimate(): string[] {
    return this.roomData?.settings?.teams?.length > 0 ? this.roomData.settings.teams : ['Global'];
  }

  get leaderboardGroups() {
      if (!this.roomData || !this.roomData.participants) return [];
      const teams = this.teamsToEstimate;
      const groups = teams.map(team => {
         let members = this.roomData.participants;
         if (team !== 'Global') {
             members = members.filter((p: any) => p.team === team);
         }
         // Sort descending by score
         members = members.slice().sort((a: any, b: any) => (b.score || 0) - (a.score || 0));
         return { team, members };
      });
      return groups.filter(g => g.members.length > 0);
  }
  
  getEstimateEntries(estimate: any) {
    if (!estimate) return [{key: 'Generell', value: '-'}];
    if (typeof estimate !== 'object') return [{key: 'Generell', value: estimate}];
    return Object.keys(estimate).map(k => ({ key: k, value: estimate[k] }));
  }
  
  copyInviteLink() {
      const url = `${window.location.origin}/join/${this.roomId}`;
      navigator.clipboard.writeText(url).then(() => {
          this.showNotification('Einladungslink in Zwischenablage kopiert!', 'success');
      });
  }

  // Participant Actions
  vote(card: any) {
    if (this.isPO || !this.hasJoined || this.roomData?.revealed) return;
    
    this.myEstimate = card;
    this.backend.submitEstimate(this.roomId, this.myParticipantId, card).subscribe();
  }
}
