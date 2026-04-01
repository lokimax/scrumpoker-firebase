# Scrumpoker Features

## 1. Product Owner (PO) Funktionen
* [x] Raum erstellen: Der PO kann einen neuen Schätzraum (Sitzung) erstellen.
* [x] Einstellungen festlegen: Beim Erstellen des Raumes kann der PO spezifische Einstellungen und Regeln für die Sitzung festlegen.
* [x] Tickets verwalten: Der PO kann innerhalb der Sitzung mehrere Tickets nacheinander vorstellen.
* [x] Schätzung anfordern: Der PO kann für das aktuell vorgestellte Ticket eine Schätzung von den Teilnehmern anfordern ("Hier mit möchte ich eine Schätzung").
* [x] Schätzungen aufdecken: Nachdem die Entwickler geschätzt haben, kann der PO alle verdeckten Schätzungen zeitgleich aufdecken.
* [x] Schätzung abschließen: Das Ticket bekommt die finale Schätzung zugewiesen.

## 2. Teilnehmer (Entwickler) Funktionen
* [x] Ticket schätzen: Entwickler können ihre Schätzung für das aktuelle Ticket abgeben. Die Schätzung bleibt zunächst für alle anderen verdeckt.

## 3. Sitzungsmanagement
* [x] Skalierbarkeit: Das System unterstützt ca. 20 gleichzeitige Sitzungen von unterschiedlichen Teams, ohne sich gegenseitig zu beeinflussen.
* [x] Historie: Die vorgestellten Tickets und deren zugehörige Schätzungen bleiben innerhalb der jeweiligen Sitzungsnummer gespeichert.

## 5. Gamification & XP System
* [x] Punktevergabe: Am Ende der Schätzung vergibt der PO die finale Wertung.
* [x] XP-Verteilung: Teilnehmer, die nah dran waren, erhalten mehr XP.
* [x] Bonus-Punkte: Ist die Spannweite (Spread) der Schätzungen hoch, gibt es automatisch mehr Punkte für die Gewinner (zur Belohnung für heiße Diskussionen).

## 6. Design & Atmosphäre
* [x] Dungeons & Dragons Theme: Das Kartendeck ist im RPG-/Pergament-Look gestaltet.
* [x] Coffee-Card: Die Karte "Coffee" wird als Kaffee-Tasse angezeigt.
* [x] Rückkehr zur Ursprungsfarbe: Das rote Material-Theme wurde wieder auf die ursprünglichen blauen/indigo Töne zurückgewechselt.

## 7. Teams und Historien-Einsicht
* [x] Team-Management: Der PO kann beim Erstellen eines Raums Teams (z.B. "Test, Entwicklung") komma-separiert anlegen. Teilnehmer ordnen sich beim Beitritt zwingend einem Team zu.
* [x] Sofort-Historie: Ist ein Ticket abgeschlossen, wandert es ohne Umwege direkt in die Historie (Zuletzt geschätzte Tickets).
* [x] Transparenz: Ein Klick auf ein historisches Ticket öffnet ein Dropdown, das anzeigt, welcher Teilnehmer in welchem Team was geschätzt hat.

## 8. Backlog & Erneutes Schätzen
* [x] Backlog / Warteschlange: POs können Tickets (Titel & Beschreibung) ins System eintragen, ohne sofort eine Schätzung anfordern zu müssen ("Backlog hinzufügen"). Sie erscheinen dann unter der PO-Steuerung in einer Warteschlange.
* [x] Aus dem Backlog schätzen: Tickets können aus dem Backlog mit einem Klick auf Schätzen an das Board gepinnt (und aus dem Backlog entfernt) werden.
* [x] Erneut schätzen: Ein bereits abgeschlossenes Ticket in der Historie hat für den PO ab sofort einen Button "Erneut". Klickt man ihn, beginnt die Schätzung für exakt dieses Ticket von vorn ohne Daten neu eingeben zu müssen.

