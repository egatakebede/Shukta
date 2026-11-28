const translations = {
  EN: {
    brand: 'Wellness Journal',
    exit: 'Quick Exit',
    title: 'A safe space to record what happened.',
    subtitle: 'Your story is yours. Share it anonymously, or track your case securely.',
    report: 'Report Anonymously',
    staff: 'Login / Sign Up to track reports',
    danger: 'In immediate danger? Call',
    whatHappened: 'What happened?',
    continue: 'Continue',
    submit: 'Submit Report',
    evidenceTitle: 'Tell us what happened in your own words.',
  },
  AM: {
    brand: 'የደህንነት ጆርናል',
    exit: 'ፈጣን መውጫ',
    title: 'የተፈጠረብህን ነገር ለመቅዳት ደህንነቱ የተጠበቀ ቦታ።',
    subtitle: 'ታሪክህ የአንተ ነው። በስም ሳታታውቅ አጋራ፣ ወይም ጉዳይህን በደህንነት ክትትል።',
    report: 'በስም ሳታታውቅ ሪፖርት አድርግ',
    staff: 'ሪፖርቶችን ለመከታተል ግባ / መዝገብ ክፈት',
    danger: 'ወዲያውኑ በአደጋ ውስጥ ነህ? ይደውሉ',
    whatHappened: 'ምን ተፈጠረ?',
    continue: 'ቀጥል',
    submit: 'ሪፖርት አስገባ',
    evidenceTitle: 'በራስህ ቃላት የተፈጠረውን ንገረን።',
  },
  OM: {
    brand: 'Galmee Nagaa',
    exit: 'Cufii Saffisaa',
    title: 'Waan si mudate barreessuuf iddoo nageenya qabu.',
    subtitle: 'Seenaa kee kan keeti. Maqaa malee hiiki, ykn haala dhimmaa kee eegaa deemi.',
    report: 'Maqaa malee gabaasi',
    staff: 'Gabaasota hordofuuf seeni / herrega uumi',
    danger: 'Balaa hatattamaa jirtuu? Bilbili',
    whatHappened: 'Maali si mudate?',
    continue: 'Itti fufi',
    submit: 'Gabaasa Ergi',
    evidenceTitle: 'Waan si mudate jechoota mataa keetiin nutti himi.',
  },
}

export function getLanguage() {
  const saved = sessionStorage.getItem('shukta_language')
  return translations[saved] ? saved : 'EN'
}

export function setLanguage(language) {
  if (translations[language]) {
    sessionStorage.setItem('shukta_language', language)
  }
}

export function t(language, key) {
  return translations[language]?.[key] || translations.EN[key] || key
}
