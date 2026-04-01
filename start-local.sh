#!/bin/bash
# start-local.sh - Scrum Poker Lokales Start-Skript

# Farben für bessere Lesbarkeit
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}>>> Starte Scrum Poker lokale Entwicklungsumgebung...${NC}"

# Aufräumen beim Beenden (STRG+C)
cleanup() {
    echo -e "\n${BLUE}>>> Stoppe alle Prozesse...${NC}"
    # Alle Kindprozesse dieses Skripts beenden
    PIDS=$(jobs -p)
    if [ -n "$PIDS" ]; then
        kill $PIDS 2>/dev/null
    fi
    echo -e "${GREEN}>>> Alles gestoppt. Bis zum nächsten Mal!${NC}"
    exit
}
trap cleanup SIGINT

# 1. Prüfen, ob node_modules existieren
if [ ! -d "firebase-functions/node_modules" ]; then
    echo -e "${BLUE}>>> Installiere Abhängigkeiten für Functions...${NC}"
    cd firebase-functions && npm install --legacy-peer-deps && cd ..
fi

if [ ! -d "scrumpoker-frontend/node_modules" ]; then
    echo -e "${BLUE}>>> Installiere Abhängigkeiten für Frontend...${NC}"
    cd scrumpoker-frontend && npm install --legacy-peer-deps && cd ..
fi

# 2. Firebase Emulatoren starten (Firestore & Functions)
# --import ./emulator-data (Optional, falls du Testdaten speichern/laden willst)
echo -e "${BLUE}>>> [1/2] Starte Firebase Emulatoren (Firestore & Cloud Functions)...${NC}"
firebase emulators:start --only firestore,functions &

echo -e "${BLUE}>>> Warte 5 Sekunden, bis die Emulatoren bereit sind...${NC}"
sleep 5

# 3. Frontend starten (Foreground)
echo -e "${BLUE}>>> [2/2] Starte Angular Frontend...${NC}"
echo -e "${GREEN}>>> Die Anwendung ist bald erreichbar unter: http://localhost:4200${NC}"
echo -e "${GREEN}>>> Den Firebase Emulator UI findest du hier: http://localhost:4000${NC}"
echo -e "${BLUE}>>> Drücke STRG+C, um alles zu beenden.${NC}"

cd scrumpoker-frontend && npm start
