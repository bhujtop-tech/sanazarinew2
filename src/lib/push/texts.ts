// Notification words in the customer's My Trip language. Same texts as the Android app (bundle L.java).
export type Lang = 'en' | 'gu' | 'hi';

/** English -> [Gujarati, Hinglish] */
const M: Record<string, [string, string]> = {
  "%s, your Kashmir trip on %s is saved": ["%s, તમારી %s ની કાશ્મીર ટ્રિપ સેવ થઈ ગઈ", "%s, aapki %s ki Kashmir trip save ho gayi"],
  "All tour updates and tickets will come here.": ["ટૂરના બધા અપડેટ અને ટિકિટ અહીં આવશે.", "Tour ke saare updates aur tickets yahan aayenge."],
  "Kashmir in 15 days, %s!": ["%s, 15 દિવસમાં કાશ્મીર!", "%s, 15 din me Kashmir!"],
  "Start your packing checklist in My Trip.": ["મારી ટ્રિપમાં પેકિંગ ચેકલિસ્ટ શરૂ કરો.", "My Trip me packing checklist shuru karo."],
  "1 week to go, %s!": ["%s, હવે ફક્ત 1 અઠવાડિયું!", "%s, bas 1 hafta baaki!"],
  "Warm clothes, ID card and medicines ready?": ["ગરમ કપડાં, ID કાર્ડ અને દવા તૈયાર?", "Garam kapde, ID card aur dawai ready?"],
  "Kashmir is cold right now": ["કાશ્મીરમાં અત્યારે ઠંડી છે", "Kashmir me abhi thand hai"],
  "Pack thermals, gloves, cap and grip shoes.": ["થર્મલ, હાથમોજાં, ટોપી અને ગ્રિપ શૂઝ રાખજો.", "Thermal, gloves, topi aur grip shoes rakhna."],
  "Your tour starts in 2 days, %s!": ["%s, તમારી ટૂર 2 દિવસમાં શરૂ!", "%s, aapka tour 2 din me shuru!"],
  "Kashmir Group Tour · %s": ["કાશ્મીર ગ્રુપ ટૂર · %s", "Kashmir Group Tour · %s"],
  "Tomorrow is the day, %s!": ["%s, કાલે નીકળવાનું છે!", "%s, kal nikalna hai!"],
  "Download your tickets so they open without internet.": ["ટિકિટ ડાઉનલોડ કરી લો, જેથી ઇન્ટરનેટ વગર પણ ખુલે.", "Tickets download kar lo, bina internet bhi khulenge."],
  "Your Kashmir tour starts today": ["આજે તમારી કાશ્મીર ટૂર શરૂ", "Aaj aapka Kashmir tour shuru"],
  "Trip Helpline: Rizwan. Have a great trip!": ["ટ્રિપ હેલ્પલાઇન: રિઝવાન. શુભ યાત્રા!", "Trip Helpline: Rizwan. Safar shubh ho!"],
  "Day %d: %s today": ["દિવસ %d: આજે %s", "Din %d: aaj %s"],
  "Welcome home, %s!": ["%s, ઘરે સ્વાગત છે!", "%s, ghar me swagat hai!"],
  "How was your trip? Tap to give us a Google review.": ["ટ્રિપ કેવી રહી? Google review આપવા ટેપ કરો.", "Trip kaisi rahi? Google review dene ke liye tap karo."],
  "Your flight ticket is ready": ["તમારી ફ્લાઇટ ટિકિટ તૈયાર છે", "Aapka flight ticket ready hai"],
  "Your return train ticket is ready": ["તમારી રિટર્ન ટ્રેન ટિકિટ તૈયાર છે", "Aapka return train ticket ready hai"],
  "Your train ticket %s is ready": ["તમારી ટ્રેન ટિકિટ (%s) તૈયાર છે", "Aapka train ticket (%s) ready hai"],
  "Tap to download.": ["ડાઉનલોડ કરવા ટેપ કરો.", "Download ke liye tap karo."],
  "Your return train is tomorrow": ["તમારી રિટર્ન ટ્રેન કાલે છે", "Aapki return train kal hai"],
  "Your ticket PDF will be removed in 7 days": ["તમારી ટિકિટ PDF 7 દિવસમાં હટી જશે", "Aapki ticket PDF 7 din me hat jayegi"],
  "Download it now if you want to keep it.": ["રાખવી હોય તો હમણાં ડાઉનલોડ કરી લો.", "Rakhni hai to abhi download kar lo."],
  "Seat confirmed!": ["સીટ કન્ફર્મ થઈ ગઈ!", "Seat confirm ho gayi!"],
  "Seat status changed": ["સીટનું સ્ટેટસ બદલાયું", "Seat ka status badla"],
  "Train": ["ટ્રેન", "Train"],
  "from %s": ["%s થી", "%s se"],
  "to %s": ["%s સુધી", "%s tak"],
  "Coach": ["કોચ", "Coach"],
  "Seat": ["સીટ", "Seat"],
  "Leave Bhuj": ["ભુજથી પ્રસ્થાન", "Bhuj se nikalna"],
  "AC sleeper bus": ["AC સ્લીપર બસ", "AC sleeper bus"],
  "Group departure": ["ગ્રુપ પ્રસ્થાન", "Group departure"],
  "On the train": ["ટ્રેન મુસાફરી", "Train safar"],
  "Sleeper / 3AC train": ["સ્લીપર / 3AC ટ્રેન", "Sleeper / 3AC train"],
  "Rajasthan": ["રાજસ્થાન", "Rajasthan"],
  "Punjab": ["પંજાબ", "Punjab"],
  "Jammu → Srinagar": ["જમ્મુ → શ્રીનગર", "Jammu → Srinagar"],
  "Private car": ["પ્રાઈવેટ કાર", "Private car"],
  "Dal Lake walk": ["દાલ લેક કિનારે", "Dal Lake kinare"],
  "Srinagar city": ["શ્રીનગર સિટી", "Srinagar city"],
  "Sonamarg": ["સોનમર્ગ", "Sonamarg"],
  "Sindh river": ["સિંધ નદી", "Sindh nadi"],
  "Glacier": ["ગ્લેશિયર", "Glacier"],
  "Gulmarg": ["ગુલમર્ગ", "Gulmarg"],
  "Snow fields": ["બરફના મેદાન", "Barf ke maidan"],
  "Hazratbal": ["હઝરતબલ", "Hazratbal"],
  "Srinagar → Pahalgam": ["શ્રીનગર → પહેલગામ", "Srinagar → Pahalgam"],
  "Shankaracharya": ["શંકરાચાર્ય", "Shankaracharya"],
  "Mughal gardens": ["મુગલ ગાર્ડન", "Mughal gardens"],
  "Kesar fields": ["કેસરના ખેતર", "Kesar ke khet"],
  "Apple valley": ["એપલ વેલી", "Apple valley"],
  "Pahalgam → Jammu": ["પહેલગામ → જમ્મુ", "Pahalgam → Jammu"],
  "Pahalgam valley": ["પહેલગામ ખીણ", "Pahalgam valley"],
  "Aishmuqam": ["એશમુકામ", "Aishmuqam"],
  "Back from Jammu": ["જમ્મુથી પરત", "Jammu se wapas"],
  "Sleeper train": ["સ્લીપર ટ્રેન", "Sleeper train"],
  "Home, Bhuj": ["ઘરે, ભુજ", "Ghar, Bhuj"],
  "Sleeper bus": ["સ્લીપર બસ", "Sleeper bus"],
  "Welcome home": ["ઘરે સ્વાગત છે", "Ghar me swagat"],
};

export function translator(lang: Lang) {
  const t = (s: string) => (lang === 'en' ? s : M[s]?.[lang === 'gu' ? 0 : 1] || s);
  const f = (s: string, ...a: (string | number)[]) => {
    let i = 0;
    return t(s).replace(/%[sd]/g, () => String(a[i++] ?? ''));
  };
  return { t, f };
}
