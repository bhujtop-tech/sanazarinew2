
export interface FollowUpTemplate {
    id: string;
    title: string;
    message: string;
    description: string;
}

export const FOLLOWUP_SEQUENCES: FollowUpTemplate[] = [
    {
        id: 's1',
        title: 'Initial Check',
        message: 'નમસ્તે {name}, સાનઝરી ટૂરિઝમ તરફથી. અમે જે ટૂર પેકેજની વિગતો મોકલાવી હતી તે આશા છે કે તમે જોઈ લીધી હશે. જો તેમાં કોઈ સુધારો વધારો હોય તો જણાવજો.',
        description: 'First follow-up after sending quotation.'
    },
    {
        id: 's2',
        title: 'Budget Match',
        message: 'કેમ છો {name}? અમે મોકલાવેલ પ્લાન તમારા બજેટ મુજબ છે કે તેમાં કંઈ ફેરફાર કરવાની જરૂર છે? જો તમે બીજું કોઈ ડેસ્ટિનેશન વિચારી રહ્યા હોવ તો પણ જણાવજો, અમે તમારા માટે બેસ્ટ પ્લાન બનાવી આપીશું.',
        description: 'Checking if budget or destination needs adjustment.'
    },
    {
        id: 's3',
        title: 'Slot Urgency',
        message: 'નમસ્તે {name}, તમારી પસંદ કરેલી તારીખ માટે હોટલ અને ફ્લાઇટના રેટ સતત વધી રહ્યા છે અને સ્લોટ્સ પણ ફુલ થઈ રહ્યા છે. જો પ્લાન કન્ફર્મ હોય તો વહેલી તકે બુકિંગ કરવા વિનંતી જેથી કરીને તમે જૂના રેટ પર બચત કરી શકો.',
        description: 'Creating urgency due to rising rates.'
    },
    {
        id: 's4',
        title: 'Guidance Offer',
        message: 'નમસ્તે {name}, મને લાગ્યું કે કદાચ તમે ટૂર પ્લાન બાબતે અત્યારે કોઈ મૂંઝવણમાં છો. તમને કોઈ ગાઈડન્સ અથવા હેલ્પની જરૂર હોય તો આપણે કોલ પર વાત કરી શકીએ? તમારા માટે જે બેસ્ટ હશે તે જ અમે સજેસ્ટ કરીશું.',
        description: 'Personal assistance for confused leads.'
    },
    {
        id: 's5',
        title: 'Future Greetings',
        message: 'કેમ છો {name}? લાગે છે કે અત્યારે તમારો ટૂરનો પ્લાન હોલ્ડ પર છે. કોઈ વાંધો નહીં, ભવિષ્યમાં જ્યારે પણ તમે ફેમિલી કે ફ્રેન્ડ્સ સાથે ટૂર પ્લાન કરો ત્યારે સાનઝરી ટૂરિઝમને ચોક્કસ યાદ કરજો. હેવ અ નાઈસ ડે!',
        description: 'Respectful closing for inactive leads.'
    }
];
