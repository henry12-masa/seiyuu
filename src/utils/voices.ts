export interface VoiceFields {
 title: string;
 reading?: string;
 roman?: string;
 agency?: string;
 official_url?: string;
 works?: string;
}

export function parseWorks(value?: string) {
 return (value ?? '').split('／').filter(Boolean).map(item => {
  const [title, ...role] = item.split('：');
  return { title: title.trim(), role: role.join('：').trim() };
 });
}

export function normalizeVoiceQuery(value: string) {
 return value.normalize('NFKC').toLocaleLowerCase('ja').replace(/[\s・･]/g, '').replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 0x60));
}
