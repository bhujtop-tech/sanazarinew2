'use client';

// Language switch for /MyTrip: English (default), Gujarati, Hinglish. Texts come from the app's L.java table
// (same words as the Android app) plus a few web-only lines. Text not in the table shows as it is.
import * as React from 'react';

export const EN = 0, GU = 1, HN = 2;
const NAMES = ['EN', 'ગુ', 'Hi'];

/** source text -> [English, Gujarati, Hinglish]; null = same as the source text. */
const M: Record<string, [string | null, string | null, string | null]> = {
 // iPhone Home Screen and notifications (web only)
 "iPhone me app jaisa rakho": ["Keep it like an app on your iPhone", "iPhone માં એપની જેમ રાખો", "iPhone me app jaisa rakho"],
 "My Trip ka icon Home Screen par aayega, aur trip ke notification bhi milenge.": ["My Trip gets its own icon on your Home Screen, with trip notifications.", "My Trip નો આઇકન Home Screen પર આવશે, અને ટ્રિપના નોટિફિકેશન પણ મળશે.", "My Trip ka icon Home Screen par aayega, aur trip ke notification bhi milenge."],
 "Pehle ye page Safari me kholo: upar ya niche menu me \"Open in Safari\" / \"Open in browser\" dabao.": ["First open this page in Safari: tap \"Open in Safari\" or \"Open in browser\" in the menu.", "પહેલા આ પેજ Safari માં ખોલો: મેનુમાં \"Open in Safari\" અથવા \"Open in browser\" દબાવો.", "Pehle ye page Safari me kholo: upar ya niche menu me \"Open in Safari\" / \"Open in browser\" dabao."],
 "Share button dabao (naye iPhone me pehle ••• dabao)": ["Tap the Share button (on newer iPhones, tap ••• first)", "Share બટન દબાવો (નવા iPhone માં પહેલા ••• દબાવો)", "Share button dabao (naye iPhone me pehle ••• dabao)"],
 "\"Add to Home Screen\" chuno, phir \"Add\"": ["Choose \"Add to Home Screen\", then \"Add\"", "\"Add to Home Screen\" પસંદ કરો, પછી \"Add\"", "\"Add to Home Screen\" chuno, phir \"Add\""],
 "Naye icon se kholo, mobile number daalo aur notification chalu karo": ["Open it from the new icon, enter your mobile number and turn on notifications", "નવા આઇકનથી ખોલો, મોબાઇલ નંબર નાખો અને નોટિફિકેશન ચાલુ કરો", "Naye icon se kholo, mobile number daalo aur notification chalu karo"],
 "Trip notification": ["Trip notifications", "ટ્રિપ નોટિફિકેશન", "Trip notification"],
 "Trip notification chalu hai": ["Trip notifications are on", "ટ્રિપ નોટિફિકેશન ચાલુ છે", "Trip notification chalu hai"],
 "Ticket, seat, time change aur roz ka plan phone par.": ["Tickets, seats, time changes and the daily plan on your phone.", "ટિકિટ, સીટ, સમયના ફેરફાર અને રોજનો પ્લાન ફોન પર.", "Ticket, seat, time change aur roz ka plan phone par."],
 "iPhone Settings > Notifications > My Trip me jaakar Allow karo.": ["Allow it in iPhone Settings > Notifications > My Trip.", "iPhone Settings > Notifications > My Trip માં જઈને Allow કરો.", "iPhone Settings > Notifications > My Trip me jaakar Allow karo."],
 "Notification chalu nahi hua. Internet check karke dobara try karo.": ["Could not turn on notifications. Check your internet and try again.", "નોટિફિકેશન ચાલુ ન થયું. ઇન્ટરનેટ તપાસીને ફરી પ્રયાસ કરો.", "Notification chalu nahi hua. Internet check karke dobara try karo."],
 "Chalu karo": ["Turn on", "ચાલુ કરો", "Chalu karo"],
 "Band karo": ["Turn off", "બંધ કરો", "Band karo"],
 "Tour updates": [
  "Tour updates",
  "ટૂર અપડેટ",
  "Tour updates"
 ],
 "Time change": [
  "Time change",
  "સમય બદલાયો",
  "Time change"
 ],
 "Bus / Train": [
  "Bus / Train",
  "બસ / ટ્રેન",
  "Bus / Train"
 ],
 "Weather": [
  "Weather",
  "હવામાન",
  "Mausam"
 ],
 "Payment": [
  "Payment",
  "પેમેન્ટ",
  "Payment"
 ],
 "Update": [
  "Update",
  "અપડેટ",
  "Update"
 ],
 "Office": [
  "Office",
  "ઓફિસ",
  "Office"
 ],
 "See all": [
  "See all",
  "બધા જુઓ",
  "Sab dekho"
 ],
 "Kam dikhao": [
  "Show less",
  "ઓછું બતાવો",
  "Kam dikhao"
 ],
 "%d min ago": [
  "%d min ago",
  "%d મિનિટ પહેલા",
  "%d min pehle"
 ],
 "%d hours ago": [
  "%d hours ago",
  "%d કલાક પહેલા",
  "%d ghante pehle"
 ],
 "%d days ago": [
  "%d days ago",
  "%d દિવસ પહેલા",
  "%d din pehle"
 ],
 "Hotel": [
  "Hotel",
  "હોટેલ",
  "Hotel"
 ],
 "%d / %d pack ho gaya": [
  "%d / %d packed",
  "%d / %d પેક થઈ ગયું",
  null
 ],
 "%d days": [
  "%d days",
  "%d દિવસ",
  "%d din"
 ],
 "%d days · 15 places": [
  "%d days · 15 places",
  "%d દિવસ · 15 જગ્યા",
  "%d din · 15 jagah"
 ],
 "%s people": [
  "%s people",
  "%s લોકો",
  "%s log"
 ],
 "10 digit ka number daalo": [
  "Enter a 10 digit number",
  "10 આંકડાનો નંબર નાખો",
  null
 ],
 "5 nights · 2 star": [
  "5 nights · 2 star",
  "5 રાત · 2 સ્ટાર",
  "5 raat · 2 star"
 ],
 "AC sleeper bus": [
  "AC sleeper bus",
  "AC સ્લીપર બસ",
  "AC sleeper bus"
 ],
 "Aishmuqam": [
  "Aishmuqam",
  "એશમુકામ",
  "Aishmuqam"
 ],
 "Android pe ye sab Sanzari Tourism app me bhi milta hai.": [
  "On Android, all of this is also in the Sanzari Tourism app.",
  "Android પર આ બધું Sanzari Tourism એપમાં પણ મળે છે.",
  null
 ],
 "Apple valley": [
  "Apple valley",
  "એપલ વેલી",
  "Apple valley"
 ],
 "B + D": [
  "B + D",
  "નાસ્તો + જમવાનું",
  "B + D"
 ],
 "BOARDING PASS": [
  "BOARDING PASS",
  "બોર્ડિંગ પાસ",
  "BOARDING PASS"
 ],
 "BOOKING": [
  "BOOKING",
  "બુકિંગ",
  "BOOKING"
 ],
 "Back from Jammu": [
  "Back from Jammu",
  "જમ્મુથી પરત",
  "Jammu se wapas"
 ],
 "Ban rahi hai…": [
  "Preparing…",
  "બની રહી છે…",
  null
 ],
 "Bhuj": [
  "Bhuj",
  "ભુજ",
  null
 ],
 "Bhuj · since 1990": [
  "Bhuj · since 1990",
  "ભુજ · 1990 થી",
  "Bhuj · since 1990"
 ],
 "Booking abhi nahi ki?": [
  "Not booked yet?",
  "હજી બુકિંગ નથી કર્યું?",
  null
 ],
 "Booking wala number daalo. Aapka group, date aur ticket apne aap aa jayenge.": [
  "Enter the number you booked with. Your group, date and ticket will show up on their own.",
  "બુકિંગ વાળો નંબર નાખો. તમારું ગ્રુપ, તારીખ અને ટિકિટ આપોઆપ આવી જશે.",
  null
 ],
 "Breakfast + dinner daily": [
  "Breakfast + dinner daily",
  "રોજ નાસ્તો + રાત્રિભોજન",
  "Roz breakfast + dinner"
 ],
 "Bus": [
  "Bus",
  "બસ",
  "Bus"
 ],
 "CLASS": [
  "CLASS",
  "ક્લાસ",
  "CLASS"
 ],
 "COACH · SEAT": [
  "COACH · SEAT",
  "કોચ · સીટ",
  "COACH · SEAT"
 ],
 "Call": [
  "Call",
  "કૉલ",
  null
 ],
 "Call ya WhatsApp karo, turant jawab milega": [
  "Call or WhatsApp, we reply fast",
  "કૉલ કે WhatsApp કરો, તરત જવાબ મળશે",
  "Call ya WhatsApp karo, turant jawab milega"
 ],
 "Chat": [
  "Chat",
  "ચેટ",
  "Chat"
 ],
 "Coach · Seat": [
  "Coach · Seat",
  "કોચ · સીટ",
  null
 ],
 "Cold cream, lip balm": [
  "Cold cream, lip balm",
  "કોલ્ડ ક્રીમ, લિપ બામ",
  null
 ],
 "Coming soon": [
  "Coming soon",
  "જલ્દી આવશે",
  "Jald aayega"
 ],
 "DAY 1 · START": [
  "DAY 1 · START",
  "દિવસ 1 · શરૂઆત",
  "DIN 1 · SHURU"
 ],
 "DEPARTS IN": [
  "DEPARTS IN",
  "પ્રસ્થાનમાં બાકી",
  "NIKALNE ME"
 ],
 "DURATION": [
  "DURATION",
  "સમય",
  "SAMAY"
 ],
 "Dal Lake walk": [
  "Dal Lake walk",
  "દાલ લેક કિનારે",
  "Dal Lake kinare"
 ],
 "Day %d": [
  "Day %d",
  "દિવસ %d",
  "Din %d"
 ],
 "Day %d of %d": [
  "Day %d of %d",
  "દિવસ %d / %d",
  "Din %d / %d"
 ],
 "Day by day": [
  "Day by day",
  "દિવસ પ્રમાણે",
  "Din ba din"
 ],
 "Dhoondh rahe hain…": [
  "Searching…",
  "શોધી રહ્યા છીએ…",
  null
 ],
 "Doosra number daalo": [
  "Use another number",
  "બીજો નંબર નાખો",
  null
 ],
 "Download": [
  "Download",
  "ડાઉનલોડ",
  null
 ],
 "Download ticket (PDF)": [
  "Download ticket (PDF)",
  "ટિકિટ ડાઉનલોડ (PDF)",
  null
 ],
 "Download PDF": [
  "Download PDF",
  "PDF ડાઉનલોડ",
  null
 ],
 "Status update hua": [
  "Status updated",
  "સ્ટેટસ અપડેટ થયું",
  null
 ],
 "Chart ban gaya, seat final hai": [
  "Chart prepared, seat is final",
  "ચાર્ટ બની ગયો, સીટ ફાઇનલ છે",
  null
 ],
 "Status roz apne aap check hota hai. Seat chart banne ke baad final hogi.": [
  "Status is checked automatically every day. The seat is final once the chart is prepared.",
  "સ્ટેટસ રોજ આપમેળે ચેક થાય છે. ચાર્ટ બન્યા પછી સીટ ફાઇનલ થશે.",
  null
 ],
 "Check PNR": [
  "Check PNR",
  "PNR ચેક કરો",
  null
 ],
 "Flight ticket": [
  "Flight ticket",
  "ફ્લાઇટ ટિકિટ",
  null
 ],
 "Glacier": [
  "Glacier",
  "ગ્લેશિયર",
  "Glacier"
 ],
 "Gloves, cap, muffler": [
  "Gloves, cap, muffler",
  "હાથમોજાં, ટોપી, મફલર",
  null
 ],
 "Group departure": [
  "Group departure",
  "ગ્રુપ પ્રસ્થાન",
  "Group departure"
 ],
 "Gulmarg": [
  "Gulmarg",
  "ગુલમર્ગ",
  null
 ],
 "Hazratbal": [
  "Hazratbal",
  "હઝરતબલ",
  "Hazratbal"
 ],
 "Home": [
  "Home",
  "હોમ",
  null
 ],
 "Home (night)": [
  "Home",
  "ઘરે",
  "Ghar"
 ],
 "Home, Bhuj": [
  "Home, Bhuj",
  "ઘરે, ભુજ",
  "Ghar, Bhuj"
 ],
 "Hotel · Deluxe 4-bed": [
  "Hotel · Deluxe 4-bed",
  "હોટેલ · ડીલક્સ 4 બેડ",
  "Hotel · Deluxe 4 bed"
 ],
 "Hotels": [
  "Hotels",
  "હોટેલ",
  null
 ],
 "ID card, postpaid SIM": [
  "ID card, postpaid SIM",
  "ઓળખપત્ર, પોસ્ટપેડ સિમ",
  null
 ],
 "Internet check karke dobara try karo.": [
  "Check your internet and try again.",
  "ઇન્ટરનેટ ચેક કરીને ફરી ટ્રાય કરો.",
  null
 ],
 "Jacket and shawl": [
  "Jacket and shawl",
  "જેકેટ અને શાલ",
  "Jacket aur shawl"
 ],
 "Jammu": [
  "Jammu",
  "જમ્મુ",
  null
 ],
 "Jammu → Srinagar": [
  "Jammu → Srinagar",
  "જમ્મુ → શ્રીનગર",
  "Jammu → Srinagar"
 ],
 "KASHMIR GROUP TOUR": [
  "KASHMIR GROUP TOUR",
  "કાશ્મીર ગ્રુપ ટૂર",
  null
 ],
 "Kashmir": [
  "Kashmir",
  "કાશ્મીર",
  null
 ],
 "Kesar fields": [
  "Kesar fields",
  "કેસરના ખેતર",
  "Kesar ke khet"
 ],
 "Koi bhi sawal? Hum saath hain": [
  "Any question? We're with you",
  "કોઈ પ્રશ્ન? અમે સાથે છીએ",
  "Koi bhi sawal? Hum saath hain"
 ],
 "Leave Bhuj": [
  "Leave Bhuj",
  "ભુજથી પ્રસ્થાન",
  "Bhuj se nikalna"
 ],
 "Light blanket for the train": [
  "Light blanket for the train",
  "ટ્રેન માટે હળવો ધાબળો",
  "Train ke liye halka kambal"
 ],
 "Maango": [
  "Ask",
  "માંગો",
  null
 ],
 "Mobile number": [
  "Mobile number (same as booking)",
  "મોબાઇલ નંબર (બુકિંગ વાળો)",
  "Mobile number (booking wala)"
 ],
 "Mobile number se trip dhoondo": [
  "Find your trip by mobile number",
  "મોબાઇલ નંબરથી ટ્રીપ શોધો",
  null
 ],
 "Mughal gardens": [
  "Mughal gardens",
  "મુઘલ ગાર્ડન",
  null
 ],
 "My Trip": [
  "My Trip",
  "મારી ટ્રિપ",
  null
 ],
 "Not included:": [
  "Not included:",
  "સામેલ નથી:",
  "Shamil nahi:"
 ],
 "ON TRIP": [
  "ON TRIP",
  "ટ્રિપ ચાલુ",
  "TRIP CHALU"
 ],
 "Office will send the reporting time on WhatsApp. Train ticket appears here": [
  "Office will send the reporting time on WhatsApp. Train ticket appears here",
  "રિપોર્ટિંગ ટાઈમ ઓફિસ WhatsApp પર મોકલશે. ટ્રેન ટિકિટ અહીં દેખાશે",
  "Reporting time office WhatsApp pe bhejega. Train ticket yahin milega"
 ],
 "On the train": [
  "On the train",
  "ટ્રેન મુસાફરી",
  "Train safar"
 ],
 "PASSENGER": [
  "PASSENGER",
  "મુસાફર",
  "YATRI"
 ],
 "PAX": [
  "PAX",
  "લોકો",
  "LOG"
 ],
 "PDF nahi ban payi. Office se ticket maango.": [
  "Could not make the PDF. Ask the office for the ticket.",
  "PDF બની નહીં. ઓફિસ પાસેથી ટિકિટ માંગો.",
  null
 ],
 "Packing": [
  "Packing",
  "પેકિંગ",
  "Packing"
 ],
 "Packing checklist": [
  "Packing checklist",
  "પેકિંગ ચેકલિસ્ટ",
  null
 ],
 "Packing list": [
  "Packing list",
  "પેકિંગ લિસ્ટ",
  null
 ],
 "Pahalgam": [
  "Pahalgam",
  "પહેલગામ",
  null
 ],
 "Pahalgam valley": [
  "Pahalgam valley",
  "પહેલગામ ખીણ",
  "Pahalgam valley"
 ],
 "Pahalgam → Jammu": [
  "Pahalgam → Jammu",
  "પહેલગામ → જમ્મુ",
  "Pahalgam → Jammu"
 ],
 "Private car": [
  "Private car",
  "પ્રાઈવેટ કાર",
  null
 ],
 "Private car · 6 days": [
  "Private car · 6 days",
  "પ્રાઈવેટ કાર · 6 દિવસ",
  "Private car · 6 din"
 ],
 "Punjab": [
  "Punjab",
  "પંજાબ",
  "Punjab"
 ],
 "RETURN": [
  "RETURN",
  "પરત",
  "WAPSI"
 ],
 "Rajasthan": [
  "Rajasthan",
  "રાજસ્થાન",
  null
 ],
 "Rizwan": [
  "Rizwan",
  "રિઝવાન",
  "Rizwan"
 ],
 "Sab pack ho gaya ✓": [
  "All packed ✓",
  "બધું પેક થઈ ગયું ✓",
  null
 ],
 "Sanzari office": [
  "Sanzari office",
  "સનઝરી ઑફિસ",
  null
 ],
 "Seat": [
  "Seat",
  "સીટ",
  null
 ],
 "Seat chart banne ke baad confirm hogi. Office aapko bata dega.": [
  "Seat will be confirmed after the chart is prepared. The office will let you know.",
  "ચાર્ટ બન્યા પછી સીટ કન્ફર્મ થશે. ઓફિસ તમને જણાવશે.",
  null
 ],
 "Seat web check-in pe milegi. Flight se 2 ghante pehle airport pahunchein.": [
  "Seat is given at web check-in. Reach the airport 2 hours before the flight.",
  "સીટ વેબ ચેક-ઇનમાં મળશે. ફ્લાઇટના 2 કલાક પહેલા એરપોર્ટ પહોંચો.",
  null
 ],
 "Shankaracharya": [
  "Shankaracharya",
  "શંકરાચાર્ય",
  "Shankaracharya"
 ],
 "Shikara, gondola, horse ride, union cab": [
  "Shikara, gondola, horse ride, union cab",
  "શિકારા, ગોંડોલા, ઘોડેસવારી, યુનિયન કેબ",
  "Shikara, gondola, horse ride, union cab"
 ],
 "Shoes with grip": [
  "Shoes with grip",
  "ગ્રિપવાળા બૂટ",
  "Grip wale joote"
 ],
 "Sindh river": [
  "Sindh river",
  "સિંધ નદી",
  "Sindh nadi"
 ],
 "Sleeper": [
  "Sleeper",
  "સ્લીપર",
  null
 ],
 "Sleeper / 3AC train": [
  "Sleeper / 3AC train",
  "સ્લીપર / 3AC ટ્રેન",
  "Sleeper / 3AC train"
 ],
 "Sleeper bus": [
  "Sleeper bus",
  "સ્લીપર બસ",
  "Sleeper bus"
 ],
 "Sleeper train": [
  "Sleeper train",
  "સ્લીપર ટ્રેન",
  "Sleeper train"
 ],
 "Snow fields": [
  "Snow fields",
  "બરફના મેદાન",
  "Barf ke maidan"
 ],
 "Sonamarg": [
  "Sonamarg",
  "સોનમર્ગ",
  null
 ],
 "Srinagar": [
  "Srinagar",
  "શ્રીનગર",
  null
 ],
 "Srinagar city": [
  "Srinagar city",
  "શ્રીનગર સિટી",
  "Srinagar city"
 ],
 "Srinagar → Pahalgam": [
  "Srinagar → Pahalgam",
  "શ્રીનગર → પહેલગામ",
  "Srinagar → Pahalgam"
 ],
 "Status": [
  "Status",
  "સ્ટેટસ",
  null
 ],
 "Sunglasses": [
  "Sunglasses",
  "સનગ્લાસ",
  null
 ],
 "TODAY": [
  "TODAY",
  "આજે",
  "AAJ"
 ],
 "TOMORROW": [
  "TOMORROW",
  "કાલે",
  "KAL"
 ],
 "TRIP COMPLETE": [
  "TRIP COMPLETE",
  "ટ્રિપ પૂરી",
  "TRIP POORI"
 ],
 "TRIP HELPLINE": [
  "TRIP HELPLINE",
  "ટ્રિપ હેલ્પલાઇન",
  "TRIP HELPLINE"
 ],
 "Thermals": [
  "Thermals",
  "થર્મલ્સ",
  null
 ],
 "Tick karte jao, yaad rahega": [
  "Tick things off as you pack",
  "ટિક કરતા જાઓ, યાદ રહેશે",
  null
 ],
 "Ticket": [
  "Ticket",
  "ટિકિટ",
  null
 ],
 "Ticket aate hi yahan PDF milegi, download kar lo": [
  "Your ticket PDFs show up here as soon as they're ready",
  "ટિકિટ તૈયાર થતાં જ અહીં PDF મળશે, ડાઉનલોડ કરી લો",
  null
 ],
 "Ticket abhi upload nahi hui. Ticket bante hi yahan aa jayegi.": [
  "No ticket uploaded yet. It will appear here as soon as it's booked.",
  "ટિકિટ હજી અપલોડ નથી થઈ. ટિકિટ બનતાં જ અહીં આવી જશે.",
  null
 ],
 "Tickets": [
  "Tickets",
  "ટિકિટ",
  null
 ],
 "Tour manager": [
  "Tour manager",
  "ટૂર મેનેજર",
  "Tour manager"
 ],
 "Train": [
  "Train",
  "ટ્રેન",
  "Train"
 ],
 "Train ticket": [
  "Train ticket",
  "ટ્રેન ટિકિટ",
  null
 ],
 "Train ticket PDF": [
  "Train ticket PDF",
  "ટ્રેન ટિકિટ PDF",
  null
 ],
 "Trip dhoondo": [
  "Find my trip",
  "ટ્રીપ શોધો",
  null
 ],
 "Trip ke dauran emergency me pehle Rizwan ko call karo": [
  "In an emergency on the trip, call Rizwan first",
  "ટ્રિપ દરમિયાન ઇમરજન્સીમાં પહેલા રિઝવાનને કૉલ કરો",
  "Trip ke dauran emergency me pehle Rizwan ko call karo"
 ],
 "Trolley bag": [
  "Trolley bag",
  "ટ્રોલી બેગ",
  null
 ],
 "Warm clothes for kids": [
  "Warm clothes for kids",
  "બાળકો માટે ગરમ કપડાં",
  "Bachchon ke garam kapde"
 ],
 "Web check-in": [
  "Web check-in",
  "વેબ ચેક-ઇન",
  null
 ],
 "Welcome home": [
  "Welcome home",
  "ઘરે સ્વાગત છે",
  "Ghar me swagat"
 ],
 "WhatsApp pe book karo": [
  "Book on WhatsApp",
  "WhatsApp પર બુક કરો",
  null
 ],
 "WhatsApp pe date aur kitne log hain bata do, hum seat confirm karenge.": [
  "Send us the date and number of people on WhatsApp, we'll confirm your seat.",
  "WhatsApp પર તારીખ અને કેટલા લોકો છો તે જણાવો, અમે સીટ કન્ફર્મ કરીશું.",
  null
 ],
 "Woollen socks": [
  "Woollen socks",
  "ઊનના મોજાં",
  "Oon ke mozay"
 ],
 "Ye number list me nahi mila. Booking wala number daalo ya WhatsApp karo.": [
  "We couldn't find this number. Enter the number you booked with, or message us on WhatsApp.",
  "આ નંબર લિસ્ટમાં ન મળ્યો. બુકિંગ વાળો નંબર નાખો અથવા WhatsApp કરો.",
  null
 ],
 "Your hotels": [
  "Your hotels",
  "તમારી હોટેલ",
  "Aapke hotel"
 ],
 "Your medicines": [
  "Your medicines",
  "તમારી દવાઓ",
  "Apni dawaiyan"
 ],
 "days": [
  "days",
  "દિવસ",
  "din"
 ],
 "hrs": [
  "hrs",
  "કલાક",
  "ghante"
 ],
 "min": [
  "min",
  "મિનિટ",
  "min"
 ],
 "sec": [
  "sec",
  "સેકન્ડ",
  "sec"
 ]
};

type Ctx = { lang: number; setLang: (l: number) => void; t: (s: string) => string; f: (s: string, ...a: (string | number)[]) => string };
const I18n = React.createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState(EN);
  React.useEffect(() => {
    const v = Number(localStorage.getItem('mytrip_lang'));
    if (v === GU || v === HN) setLangState(v);
  }, []);
  const value = React.useMemo<Ctx>(() => {
    const t = (s: string) => {
      if (!s) return s;
      const v = M[s];
      return (v && v[lang]) || s;
    };
    const f = (s: string, ...a: (string | number)[]) => {
      let i = 0;
      return t(s).replace(/%[sd]/g, () => String(a[i++] ?? ''));
    };
    const setLang = (l: number) => { setLangState(l); localStorage.setItem('mytrip_lang', String(l)); };
    return { lang, setLang, t, f };
  }, [lang]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n(): Ctx {
  const c = React.useContext(I18n);
  if (!c) throw new Error('useI18n outside I18nProvider');
  return c;
}

/** Small EN / ગુ / Hi pill, next to the call button (same as the app). */
export function LangToggle() {
  const { lang, setLang } = useI18n();
  return (
    <div className="flex rounded-full p-[3px] shadow-sm" style={{ background: '#E9EDEB' }} role="group" aria-label="Language">
      {NAMES.map((n, i) => (
        <button key={n} onClick={() => setLang(i)} aria-pressed={lang === i}
          className="h-[28px] min-w-[34px] rounded-full px-2 text-[12.5px] font-bold leading-none"
          style={lang === i ? { background: '#0B7A3E', color: '#fff' } : { color: '#4B5563' }}>
          {n}
        </button>
      ))}
    </div>
  );
}
