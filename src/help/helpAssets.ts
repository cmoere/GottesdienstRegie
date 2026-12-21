const screenshots:Record<string,string>={
  'Preflight':'test-preparation.png','ON AIR':'test-preparation.png',
  'Pre-Service & Post-Service':'postprogram.png',
  'Einstellungen':'banner-settings.png','Audioausgänge':'audio-settings.png','Routing-Probleme':'audio-settings.png',
  'Medien':'media-library.png','Cloud-Medien':'media-library.png','Unsplash':'media-library.png','Videos':'media-library.png','Audio Browser':'media-library.png','Background Audio':'audio-settings.png',
  'Erste Schritte':'operator-workspace.png','Benutzeroberfläche':'operator-workspace.png','Ablauf':'operator-workspace.png','Vorschau':'operator-workspace.png','Veranstaltung verknüpfen':'operator-workspace.png','Inhalte hinzufügen':'operator-workspace.png',
  'Timer':'countdown-library.png','Loop-Elemente':'meldungen.png','Bibel':'osb-settings.png',
  'SCHNELLSTART':'operator-workspace.png','MAIN / STAGE / LIVESTREAM':'operator-workspace.png','Quick Screens':'countdown-library.png',
  'Current / Next':'operator-workspace.png','Servicezeit & Verspätung':'postprogram.png','AUDIO':'audio-settings.png','Vorhören':'audio-settings.png','Stop Background Audio':'audio-settings.png',
  'PRÄSENTATION':'operator-workspace.png','Präsentationen':'operator-workspace.png','Folien':'operator-workspace.png','Übergänge & Auto-Advance':'operator-workspace.png',
  
  'SYSTEM':'settings-window.png','Updates':'settings-window.png','Speicher verwalten':'settings-window.png','Lokale Sprachpakete':'settings-window.png','Sync / Offline / Preload':'settings-window.png',
  'Systembenachrichtigungen':'banner-settings.png','Gemeinsame Gemeinde-PCs':'settings-window.png','Webseiten':'media-library.png','KI-Motive':'media-library.png',
};
export function helpScreenshot(id:string):string|undefined{return screenshots[id]}
export const currentHelpImages=[...new Set(Object.values(screenshots))];
