#!/bin/bash

# Farben für die Ausgabe definieren
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}>>> Starte Scrum Poker Deployment...${NC}"

# 1. Schritt: Frontend bauen (Angular)
echo -e "${GREEN}>>> Schritt 1: Frontend Bauen (Angular Production Build)${NC}"
cd scrumpoker-frontend
npm run build
if [ $? -ne 0 ]; then
    echo -e "\033[0;31m❌ Frontend-Build fehlgeschlagen. Abbruch.${NC}"
    exit 1
fi
cd ..

# 2. Schritt: Deployment zu Firebase
echo -e "${GREEN}>>> Schritt 2: Deployment zu Firebase (Hosting & Functions)${NC}"
npx firebase deploy
if [ $? -ne 0 ]; then
    echo -e "\033[0;31m❌ Firebase-Deployment fehlgeschlagen. Abbruch.${NC}"
    exit 1
fi

echo -e "${BLUE}>>> ✅ Deployment erfolgreich abgeschlossen!${NC}"
