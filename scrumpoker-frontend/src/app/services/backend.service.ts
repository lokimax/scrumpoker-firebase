import { Injectable, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { doc, onSnapshot } from 'firebase/firestore';
import { firestoreDb } from '../firebase.config';

@Injectable({
  providedIn: 'root'
})
export class BackendService {
  private baseUrl = environment.apiUrl;

  constructor(
    private http: HttpClient, 
    private zone: NgZone
  ) { }

  createRoom(poName: string, settings: any, poPassword?: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/rooms`, { poName, settings, poPassword });
  }

  private getAuthHeaders(roomId: string) {
      const token = localStorage.getItem('scrum_po_token_' + roomId);
      return { headers: { 'X-PO-Token': token || '' } };
  }
  
  poLogin(roomId: string, password: string): Observable<any> {
      return this.http.post(`${this.baseUrl}/rooms/${roomId}/po-login`, { password });
  }

  joinRoom(roomId: string, name: string, team: string = ''): Observable<any> {
    return this.http.post(`${this.baseUrl}/rooms/${roomId}/join`, { name, team });
  }

  submitTicket(roomId: string, title: string, description: string, backlogId?: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/rooms/${roomId}/ticket`, { title, description, backlogId }, this.getAuthHeaders(roomId));
  }

  addToBacklog(roomId: string, title: string, description: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/rooms/${roomId}/backlog`, { title, description }, this.getAuthHeaders(roomId));
  }

  removeFromBacklog(roomId: string, ticketId: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/rooms/${roomId}/backlog/${ticketId}`, this.getAuthHeaders(roomId));
  }

  submitEstimate(roomId: string, participantId: string, estimate: number | string): Observable<any> {
    return this.http.post(`${this.baseUrl}/rooms/${roomId}/estimate`, { participantId, estimate });
  }

  revealEstimates(roomId: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/rooms/${roomId}/reveal`, {}, this.getAuthHeaders(roomId));
  }

  finalizeEstimate(roomId: string, finalEstimates: Record<string, number | string>): Observable<any> {
    return this.http.post(`${this.baseUrl}/rooms/${roomId}/finalize`, { finalEstimates }, this.getAuthHeaders(roomId));
  }

  // Uses direct Firestore Listener for real-time updates in production
  // This is the most reliable way on Firebase Hosting/Functions
  getRoomEvents(roomId: string): Observable<any> {
    const docRef = doc(firestoreDb, 'rooms', roomId);
    return new Observable(observer => {
        const unsubscribe = onSnapshot(docRef, 
            (snapshot) => {
                this.zone.run(() => {
                    if (snapshot.exists()) {
                        observer.next(snapshot.data());
                    } else {
                        // Document doesn't exist YET. 
                        // Instead of erroring out (which redirects the user), 
                        // we stay subscribed and wait for it to appear.
                        console.warn('Room not yet found in Firestore, waiting...');
                    }
                });
            }, 
            (error) => {
                this.zone.run(() => {
                    observer.error(error);
                });
            }
        );
        return () => unsubscribe();
    });
  }
}
