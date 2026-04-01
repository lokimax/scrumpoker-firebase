import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BackendService } from '../services/backend.service';
import { ThemeService } from '../services/theme.service';

@Component({
  selector: 'app-room-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './room-create.component.html',
  styleUrl: './room-create.component.scss'
})
export class RoomCreateComponent {
  poName: string = '';
  deckType: string = 'fibonacci';
  customDeck: string = '1, 2, 3, 5, 8, 13, 21, ?, Coffee';
  teamsStr: string = 'Test, Entwicklung';
  poPassword: string = Math.random().toString(36).substring(2, 6).toUpperCase();
  showPassword: boolean = false;
  loading: boolean = false;
  error: string | null = null;

  constructor(
    private backend: BackendService, 
    private router: Router,
    public themeService: ThemeService
  ) {}

  get cards(): any[] {
    if (this.deckType === 'tshirt') {
      return ['XS', 'S', 'M', 'L', 'XL', 'XXL', '?', 'Coffee'];
    }
    if (this.deckType === 'custom') {
      return this.customDeck.split(',').map(c => {
         const num = parseInt(c.trim());
         return isNaN(num) ? c.trim() : num;
      });
    }
    // Fibonacci by default
    return [1, 2, 3, 5, 8, 13, 21, '?', 'Coffee'];
  }

  createRoom() {
    if (!this.poName.trim()) {
      this.error = 'Bitte gib einen Namen ein.';
      return;
    }

    this.loading = true;
    this.error = null;

    const settings = {
        cards: this.cards,
        teams: this.teamsStr.split(',').map(t => t.trim()).filter(t => t.length > 0)
    };

    this.backend.createRoom(this.poName, settings, this.poPassword).subscribe({
      next: (res) => {
        this.loading = false;
        // As PO, we also automatically join the room or just manage it.
        sessionStorage.setItem('scrum_po_name', this.poName);
        sessionStorage.setItem('scrum_po_room', res.roomId);
        if (res.poToken) {
            localStorage.setItem('scrum_po_token_' + res.roomId, res.poToken);
        }
        
        // Brief delay for Firestore replication consistency 
        // to avoid race conditions on first fetch
        setTimeout(() => {
          this.router.navigate(['/room', res.roomId]);
        }, 800);
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Fehler beim Erstellen des Raumes.';
        console.error(err);
      }
    });
  }
}
