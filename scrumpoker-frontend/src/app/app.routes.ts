import { Routes } from '@angular/router';
import { RoomCreateComponent } from './room-create/room-create.component';
import { RoomSessionComponent } from './room-session/room-session.component';
import { ParticipantViewComponent } from './participant-view/participant-view.component';

export const routes: Routes = [
  { path: '', component: RoomCreateComponent },
  { path: 'room/:id', component: RoomSessionComponent },
  { path: 'join/:id', component: ParticipantViewComponent },
];
