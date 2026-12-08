/** Emoji and notice objects of the object library. They are inserted as ordinary, editable text elements. */
export const emojiObjects=['😀','😊','😍','🥳','😎','🤩','🙏','👏','🙌','👍','👋','🤝','❤️','🧡','💛','💚','💙','💜','🤍','💖','✨','⭐','🌟','🔥','🎉','🎊','🎈','🎁','🎂','🍰','☕','🍪','🍕','🍽️','🎵','🎶','🎤','🎸','🎹','🥁','📖','✝️','⛪','🕊️','🕯️','🙋','👨‍👩‍👧‍👦','👶','🧒','👫','🎄','🎅','⛄','❄️','🌷','🌸','🌻','🍂','☀️','🌈','🌙','⚡','🌍','🐣','🥚','🐑','📅','⏰','📍','📣','📢','💡','✅','❌','⚠️','❗','❓','➡️','⬅️','⬆️','⬇️','🔔','📱','💻','📷','🎥','🎬','📺','🎮','⚽','🏃','🚗','🚌','🚲','✈️','🏠','🎓','💬','✉️','📝','🔗','💰','🎯','🏆','🥇','👑','💐','🌱','🍀','🌊','⛺','🎨'] as const;

export type NoticeObject={id:string;text:string;background:string;color:string};
export const noticeObjects:NoticeObject[]=[
 {id:'new',text:'NEU!',background:'#d40000',color:'#ffffff'},
 {id:'register',text:'Jetzt anmelden',background:'#699f3e',color:'#ffffff'},
 {id:'registration-open',text:'Anmeldung offen',background:'#608f9a',color:'#ffffff'},
 {id:'last-places',text:'Nur noch wenige Plätze',background:'#e8a317',color:'#1b1b1b'},
 {id:'sold-out',text:'Ausgebucht',background:'#5a5a5a',color:'#ffffff'},
 {id:'today',text:'HEUTE',background:'#d40000',color:'#ffffff'},
 {id:'live',text:'LIVE',background:'#e01b24',color:'#ffffff'},
 {id:'free',text:'Eintritt frei',background:'#699f3e',color:'#ffffff'},
 {id:'welcome',text:'Herzlich willkommen',background:'#608f9a',color:'#ffffff'},
 {id:'save-date',text:'Save the Date',background:'#1d2b33',color:'#ffffff'},
 {id:'soon',text:'Bald',background:'#b6bec3',color:'#1b1b1b'},
 {id:'info',text:'Info',background:'#608f9a',color:'#ffffff'},
 {id:'tip',text:'Tipp',background:'#e8a317',color:'#1b1b1b'},
 {id:'attention',text:'Achtung',background:'#d40000',color:'#ffffff'},
 {id:'thanks',text:'Danke!',background:'#699f3e',color:'#ffffff'},
 {id:'more-info',text:'Mehr Infos',background:'#ffffff',color:'#1d2b33'},
];
