import { API_URL } from './api'

const translations = {
  EN: {
    brand: 'Wellness Journal',
    exit: 'Quick Exit',
    title: 'A safe space to record what happened.',
    subtitle: 'Your story is yours. Share it anonymously, or track your case securely.',
    report: 'Report Anonymously',
    staff: 'Login / Sign Up to track reports',
    danger: 'In immediate danger? Call',
    aboutTitle: 'About Shukta',
    aboutDescription: 'Shukta helps people in Sidama safely report harm, choose whether to share a report with a support organization, and follow up using a case code.',
    whatHappened: 'What happened?',
    continue: 'Continue',
    submit: 'Submit Report',
    evidenceTitle: 'Tell us what happened in your own words.', incidentOnline: 'Online Abuse', incidentPhysical: 'Physical Violence', incidentHarassment: 'Harassment', incidentProperty: 'Property / Inheritance', incidentOther: 'Other', step: 'Step',
    quickExit: 'Quick Exit', back: 'Back', sidamaRegion: 'Sidama Region',
    whereHappened: 'Where did this happen?', locationOptional: 'All location details are optional. Skip any detail you do not know or do not want to share.',
    region: 'Region', zone: 'Zone / Sub-city', woreda: 'Woreda', optional: 'Optional', preferNotSay: 'Prefer not to say', required: 'Required',
    chooseHawassa: 'Choose Hawassa above to select a Hawassa woreda.', description: 'Description',
    sharePlaceholder: 'Share as much or as little as you feel comfortable...', evidenceOptional: 'Upload screenshots, photos, or a voice note. (Optional)',
    recordingUnsupported: 'Voice recording is not supported by this browser.', microphoneDenied: 'Microphone access was denied or unavailable.',
    evidenceUploadWarning: 'Your report was submitted, but some attachments could not be uploaded. You can continue without them; do not submit the report again.',
    submissionFailed: 'The report could not be submitted. Please try again.',
    chooseFile: 'Choose File', recordVoice: 'Record voice note', stopRecording: 'Stop recording', remove: 'Remove',
    supportedFiles: 'Supported: JPG, PNG, WebP, MP4, PDF, and common audio files. Maximum 10 MB each.',
    whereContact: 'How should we contact you?', appOnly: 'Through this app only (Anonymous)', phoneCall: 'Phone Call', sms: 'SMS',
    phoneNumber: 'Phone Number', safeTime: 'Safe time to contact', morning: 'Morning (9:00 AM – 12:00 PM)', afternoon: 'Afternoon (2:00 PM – 5:00 PM)', evening: 'Evening', anytime: 'Any time',
    contactRequired: 'Required. Choose app-only support to remain anonymous and avoid phone contact.',
    consentReport: 'I consent to processing this report for support and follow-up.', ownExperience: 'Are you reporting your own experience?',
    ownExperienceYes: 'Yes, this is my experience', ownExperienceNo: 'No, I am reporting for someone else',
    submitting: 'Submitting report...', fieldsGuide: 'Fields marked Required must be completed. All other details are optional.',
    chooseHarm: 'Choose the type of harm before continuing.', enterPhone: 'Enter a phone number so we can contact you, or choose app-only support.',
    consentRequired: 'Please consent to processing this report before submitting.', reporterRequired: 'Please tell us whether you are reporting your own experience.',
    reportSaved: 'Your report has been submitted and saved. Choosing an organization to share it with is optional.', reportLinkError: 'Your report could not be linked to this organization.',
    whoShouldSee: 'Who should see this report?', providerCapacity: 'We only show organizations that currently have space to help you.',
    continueWithoutSharing: 'Continue without sharing', shareWith: 'Share with', reviewSharing: 'Review and choose what will be shared with this organization:',
    shareDescription: 'Description of the incident', sharePhone: 'Your phone number (If provided)', shareEvidence: 'Evidence/Screenshots', shareName: 'Your Name (If provided)',
    agreeing: 'Sharing...', agreeShare: 'Agree & Share', cancel: 'Cancel', reportRecorded: 'Your report is safely recorded.',
    copyCode: 'Copy', copied: 'Copied', recordWarning: 'Take a screenshot of this code or write it down. We cannot recover it if you lose it.',
    returnHome: 'Return to Home', capacityAvailable: 'Capacity: Available', capacityLimited: 'Limited Space',
    providerLogin: 'Provider Login', providerLoginSubtitle: 'For authorized NGO staff only.', supportingSafely: 'Supporting women safely.', providerPortal: 'Wellness Journal Provider Portal', providerDescription: 'Authorized NGO staff and administrators can access their secure case dashboard here.',
    emailAddress: 'Email Address', password: 'Password', login: 'Log In', authenticating: 'Authenticating...', backPublic: '← Back to Public Form',
    trackReports: 'Track reports', signUp: 'Sign Up', name: 'Name', email: 'Email', confirmPassword: 'Confirm Password', createAccount: 'Create Account', pleaseWait: 'Please wait...', continueAnonymous: 'Continue anonymously',
    sendCode: 'Send code', verificationCode: 'Email verification code', resendCode: 'Resend code', forgotPassword: 'Forgot password?', backToLogin: 'Back to login', resetPassword: 'Reset password', newPassword: 'New password', otpSent: 'A code has been sent if this address is eligible.', passwordResetSuccess: 'Your password was updated. Please sign in.',
    faydaDemoButton: 'Preview Fayda verification (Demo)',
    faydaDemoTitle: 'Fayda verification demo',
    faydaDemoDescription: 'This preview shows where optional Fayda verification could fit into reporter signup.',
    faydaDemoNotice: 'Demo only: Shukta is not connected to Fayda. No identity information is requested, checked, or saved.',
    signupSafety: 'Using an email helps you track your case, but anyone with access to your email may see messages from us. We use a neutral sender name. For maximum safety, report anonymously.',
    acceptInvitation: 'Accept invitation', acceptInvitationSubtitle: 'Create your account password.', invitationMissing: 'Invitation token is missing.', fullName: 'Full name', creatingAccount: 'Creating account...'
  },
  AM: {
    brand: 'የደህንነት ጆርናል',
    exit: 'ፈጣን መውጫ',
    title: 'የተፈጠረብሽ ነገር ለመቅዳት ደህንነቱ የተጠበቀ ቦታ።',
    subtitle: 'ታሪክሽ የአንቺ ነው። በስም ሳትገለጺ አጋሪ፣ ወይም ጉዳይሽን በደህንነት ክትተዪ።',
    report: 'በስም ሳትገለጺ ሪፖርት አድርጊ',
    staff: 'ሪፖርቶችን ለመከታተል ግባ / መዝገብ ክፈት',
    danger: 'ወዲያውኑ በአደጋ ውስጥ ነሽ? ይደውሉ',
    aboutTitle: 'ስለ Shukta',
    aboutDescription: 'Shukta በሲዳማ ያሉ ሰዎች ጉዳትን በደህንነት እንዲያሳውቁ፣ ሪፖርታቸውን ለድጋፍ ድርጅት ማጋራት እንደሚፈልጉ እንዲመርጡ እና የጉዳይ ኮድ በመጠቀም እንዲከታተሉ ይረዳል።',
    whatHappened: 'ምን ተፈጠረ?',
    continue: 'ቀጥል',
    submit: 'ሪፖርት አስገባ',
    evidenceTitle: 'በራስሽ ቃላት የተፈጠረውን ንገሪን።', incidentOnline: 'የመስመር ላይ በደል', incidentPhysical: 'አካላዊ ጥቃት', incidentHarassment: 'ማስፈራሪያ / ጫና', incidentProperty: 'ንብረት / ውርስ', incidentOther: 'ሌላ', step: 'ደረጃ',
    quickExit: 'ፈጣን መውጫ', back: 'ተመለስ', sidamaRegion: 'ሲዳማ ክልል',
    whereHappened: 'ይህ የተፈጠረው የት ነው?',     locationOptional: 'የመገኛ መረጃዎች አማራጭ ናቸው። የማታውቂውን ወይም ማጋራት የማትፈልጊውን ችላ በዪ።',    region: 'ክልል', zone: 'ዞን / ንዑስ ከተማ', woreda: 'ወረዳ', optional: 'አማራጭ', preferNotSay: 'መናገር አልፈልግም', required: 'የግድ',
    chooseHawassa: 'የሃዋሳን ወረዳ ለመምረጥ ከላይ ሃዋሳን ይምረጡ።', description: 'መግለጫ',
    sharePlaceholder: 'ምቾት እንደሚሰማሽ ብዙም ወይም ጥቂት መረጃ አጋሪ...', evidenceOptional: 'ቅጽበታዊ ምስሎችን፣ ፎቶዎችን ወይም የድምፅ ማስታወሻን ይጫኑ። (አማራጭ)',
    recordingUnsupported: 'የድምፅ መቅዳት በዚህ አሳሽ አይደገፍም።', microphoneDenied: 'የማይክሮፎን መዳረሻ ተከልክሏል ወይም አይገኝም።',
    evidenceUploadWarning: 'ሪፖርትሽ ገብቶ ተቀምጧል፣ ነገር ግን አንዳንድ ማስረጃዎች ሊጫኑ አልቻሉም። ሳትጫኚው መቀጠል ትችያለሽ፤ ሪፖርቱን እንደገና አታስገቢ።',
    submissionFailed: 'ሪፖርቱ ሊገባ አልቻለም። እንደገና ይሞክሩ።',
    chooseFile: 'ፋይል ይምረጡ', recordVoice: 'የድምፅ ማስታወሻ ይቅዱ', stopRecording: 'መቅዳት ያቁሙ', remove: 'አስወግድ',
    supportedFiles: 'የሚደገፉ: JPG፣ PNG፣ WebP፣ MP4፣ PDF እና የተለመዱ የድምፅ ፋይሎች። እያንዳንዱ ከ10 MB መብለጥ የለበትም።',
    whereContact: 'እንዴት እንገናኝ?', appOnly: 'በዚህ መተግበሪያ ብቻ (ስም-አልባ)', phoneCall: 'የስልክ ጥሪ', sms: 'ኤስኤምኤስ',
    phoneNumber: 'ስልክ ቁጥር', safeTime: 'ለማግኘት የሚመች ጊዜ', morning: 'ጠዋት (9:00 AM – 12:00 PM)', afternoon: 'ከሰዓት በኋላ (2:00 PM – 5:00 PM)', evening: 'ምሽት', anytime: 'በማንኛውም ጊዜ',
    contactRequired: 'የግድ። ስም-አልባ ለመሆን እና የስልክ ግንኙነትን ለማስቀረት መተግበሪያ-ብቻን ይምረጡ።',
    consentReport: 'ይህን ሪፖርት ለድጋፍ እና ክትትል ለማካሄድ ፍቃድ ሰጥቻለሁ።', ownExperience: 'ራስሽን ተሞክሮ እያስገባሽ ነው?',
    ownExperienceYes: 'አዎ፣ ይህ የእኔ ተሞክሮ ነው', ownExperienceNo: 'አይ፣ ለሌላ ሰው እያስገባሽ ነው',
    submitting: 'ሪፖርት እየገባ ነው...', fieldsGuide: 'የግድ የተባሉት መረጃዎች መሙላት አለባቸው። ሌሎቹ አማራጭ ናቸው።',
    chooseHarm: 'ከመቀጠልሽ በፊት የጉዳት አይነትን ምረጪ።', enterPhone: 'ልንገናኝሽ የሚያስችል ስልክ ቁጥር አስገቢ፣ ወይም መተግበሪያ-ብቻን ምረጪ።',
    consentRequired: 'ሪፖርቱን ከማስገባትሽ በፊት ማስኬድ ፍቃድ ስጪ።', reporterRequired: 'የራስሽን ተሞክሮ እያስገባሽ እንደሆነ ንገሪን።',
    reportSaved: 'ሪፖርትሽ ገብቶ ተቀምጧል። ድርጅት ከማጋራትሽ መምረጥ አማራጭ ነው።', reportLinkError: 'ሪፖርትሽ ከዚህ ድርጅት ጋር ሊገናኝ አልቻለም።',
    whoShouldSee: 'ይህን ሪፖርት ማን ማየት አለበት?', providerCapacity: 'አሁን ለመርዳት ቦታ ያላቸው ድርጅቶችን ብቻ እናሳያለን።',
    continueWithoutSharing: 'ሳትጋሪ ቀጥሚ', shareWith: 'ከዚህ ድርጅት ጋር አጋሪ', reviewSharing: 'በዚህ ድርጅት ምን እንደምትጋሪ ገምግሚና ምረጪ:',
    shareDescription: 'የክስተቱ መግለጫ', sharePhone: 'ስልክ ቁጥርሽ (ካስገቢሽ)', shareEvidence: 'ማስረጃ / ቅጽበታዊ ምስሎች', shareName: 'ስምሽ (ካስገቢሽ)',
    agreeing: 'እየተጋራሽ ነው...', agreeShare: 'ተስማሚና አጋሪ', cancel: 'ሰርዚ', reportRecorded: 'ሪፖርትሽ ደህንነቱ ተጠብቆ ተመዝግቧል።',
    copyCode: 'ቅዳ', copied: 'ተቀድቷል', recordWarning: 'ይህን ኮድ የስክሪን ፎቶ አንሺ ወይም ጻፊው። ካጣሽ መመለስ አንችልም።',
    returnHome: 'ወደ መነሻ ይመለሱ', capacityAvailable: 'አቅም: አለ', capacityLimited: 'ውስን ቦታ',
    providerLogin: 'የአገልግሎት ሰጪ መግቢያ', providerLoginSubtitle: 'ለተፈቀደላቸው የNGO ሰራተኞች ብቻ።', supportingSafely: 'ሴቶችን ደህንነታቸው ተጠብቆ መደገፍ።', providerPortal: 'የWellness Journal አገልግሎት ሰጪ ፖርታል', providerDescription: 'የተፈቀዱ የNGO ሰራተኞች እና አስተዳዳሪዎች ደህንነታቸው የተጠበቀ የጉዳይ ዳሽቦርዳቸውን እዚህ ማግኘት ይችላሉ።',
    emailAddress: 'ኢሜይል አድራሻ', password: 'የይለፍ ቃል', login: 'ግባ', authenticating: 'በመረጋገጥ ላይ...', backPublic: '← ወደ አደራሽ ቅጽ ተመለስ',
    trackReports: 'ሪፖርቶችን ተከታተዪ', signUp: 'ተመዝገቢ', name: 'ስም', email: 'ኢሜይል', confirmPassword: 'የይለፍ ቃልሽን አረጋግጪ', createAccount: 'መለያ ፍጠሪ', pleaseWait: 'እባክሽ ጠብቂ...', continueAnonymous: 'በስም ሳትገለጺ ቀጥሚ',
    sendCode: 'ኮድ ላክ', verificationCode: 'የኢሜይል ማረጋገጫ ኮድ', resendCode: 'ኮዱን እንደገና ላክ', forgotPassword: 'የይለፍ ቃል ረሱ?', backToLogin: 'ወደ መግቢያ ተመለስ', resetPassword: 'የይለፍ ቃል ዳግም አስጀምር', newPassword: 'አዲስ የይለፍ ቃል', otpSent: 'ለዚህ አድራሻ ኮድ ተልኳል።',     passwordResetSuccess: 'የይለፍ ቃልሽ ተቀይሯል። እባክሽ ግቢ።',    signupSafety: 'ኢሜይል መጠቀም ጉዳይሽን እንድትከታተዪ ይረዳል፣ ነገር ግን ኢሜይልሽን የሚያገኝ ማንኛውም ሰው መልዕክቶቻችንን ሊያይ ይችላል። ለከፍተኛ ደህንነት በስም ሳትገለጺ አስገቢ።',
    faydaDemoButton: 'የFayda ማረጋገጫ ማሳያ (Demo)',
    faydaDemoTitle: 'የFayda ማረጋገጫ ማሳያ',
    faydaDemoDescription: 'ይህ ማሳያ በሪፖርተር ምዝገባ ውስጥ የFayda ማረጋገጫ የት ሊካተት እንደሚችል ያሳያል።',
    faydaDemoNotice: 'ማሳያ ብቻ፦ Shukta ከFayda ጋር አልተገናኘም። ምንም የመታወቂያ መረጃ አይጠየቅም፣ አይረጋገጥም ወይም አይቀመጥም።',
    acceptInvitation: 'ግብዣን ተቀበሊ', acceptInvitationSubtitle: 'የመለያሽ የይለፍ ቃል ፍጠሪ።', invitationMissing: 'የግብዣ ማስረጃ የለም።', fullName: 'ሙሉ ስም', creatingAccount: 'መለያ እየተፈጠረ ነው...'
  },
  OM: {
    brand: 'Galmee Nagaa',
    exit: 'Cufii Saffisaa',
    title: 'Waan si mudate barreessuuf iddoo nageenya qabu.',
    subtitle: 'Seenaa kee kan keeti. Maqaa malee hiiki, ykn haala dhimmaa kee eegaa deemi.',
    report: 'Maqaa malee gabaasi',
    staff: 'Gabaasota hordofuuf seeni / herrega uumi',
    danger: 'Balaa hatattamaa jirtuu? Bilbili',
    aboutTitle: 'Waa’ee Shukta',
    aboutDescription: 'Shukta namoonni Sidaamaa keessa jiran miidhaa nageenyaan akka gabaasan, gabaasa isaanii dhaabbata deeggarsaaf qooduu akka filatan, akkasumas koodii dhimmaa fayyadamuun hordofuu akka danda’an gargaara.',
    whatHappened: 'Maali si mudate?',
    continue: 'Itti fufi',
    submit: 'Gabaasa Ergi',
    evidenceTitle: 'Waan si mudate jechoota mataa keetiin nutti himi.', incidentOnline: 'Miidhaa Intarneetii', incidentPhysical: 'Jeermii Qaamaa', incidentHarassment: 'Miidhaa / Dhiphina', incidentProperty: 'Qabeenya / Dhanneessaa', incidentOther: 'Kan biraa', step: 'Sadarkaa',
    quickExit: 'Cufii Saffisaa', back: 'Duubatti deebi’i', sidamaRegion: 'Naannoo Sidaamaa',
    whereHappened: 'Kun eessa mudate?', locationOptional: 'Bal’ina bakka hundi dirqama miti. Hin beekne ykn hirmaachuu hin barbaadne dhiisi.',
    region: 'Naannoo', zone: 'Zone / Magaalaa xiqqaa', woreda: 'Woredaa', optional: 'Dirqama miti', preferNotSay: 'Jechuu hin barbaadu', required: 'Dirqama',
    chooseHawassa: 'Woredaa Haawaasaa filachuuf olitti Haawaasaa filadhu.', description: 'Ibsa',
    sharePlaceholder: 'Mijata sitti ta’etti hedduu yookiin xiqqoo ibsaa...', evidenceOptional: 'Fakkaasaa, suuraa, ykn yaadannoo sagalee olkaa’i. (Dirqama miti)',
    recordingUnsupported: 'Waraabbii sagalee biraawzariin kanaan hin deeggaramu.', microphoneDenied: 'Hayyamni maayikirofoonii dhorkameera ykn hin jiraatu.',
    evidenceUploadWarning: 'Gabaasni kee ergamee olkaa’ameera; ragaan tokko tokko garuu olkaa’uu hin dandeenye. Ragaas dabalanii osoo hin hirmaatin itti fufuu dandeessu; gabaasa kana lammata hin ergin.',
    submissionFailed: 'Gabaasni hin ergamne. Mee deebisii yaali.',
    chooseFile: 'Faayilii filadhu', recordVoice: 'Yaadannoo sagalee waraabi', stopRecording: 'Waraabbii dhaabi', remove: 'Haquu',
    supportedFiles: 'Kan deeggaramu: JPG, PNG, WebP, MP4, PDF, fi faayilii sagalee beekamoo. Tokkoon 10 MB ol hin taane.',
    whereContact: 'Akkaamiin si qunnamna?', appOnly: 'Appiin kana qofaa (Maqaa malee)', phoneCall: 'Bilbila', sms: 'SMS',
    phoneNumber: 'Lakkoofsa bilbilaa', safeTime: 'Yeroo quunnamtii siif mijatu', morning: 'Ganama (9:00 AM – 12:00 PM)', afternoon: 'Walgahii booda (2:00 PM – 5:00 PM)', evening: 'Galgalessa', anytime: 'Yeroo kamiyyuu',
    contactRequired: 'Dirqama. Maqaa malee ta’uuf yoo barbaadde yookiin quunnamtii bilbilaa dhowwachuuf appii qofaa filadhu.',
    consentReport: 'Gabaasa kana tajaajilaafi hordoffiiif hojjetamuuf hayyama kenna.', ownExperience: 'Muuxannoo kee mataa keetiin gabaasaa jirtaa?',
    ownExperienceYes: 'Eeyyee, kun muuxannoo koo', ownExperienceNo: 'Lakki, nama biraaif gabaasaa jira',
    submitting: 'Gabaasa ergaa jira...', fieldsGuide: 'Dirqama jedhee qabame guutamuu qaba. Iddoon hafee dirqama miti.',
    chooseHarm: 'Itti fuufuu keetii dura gosa miidhaa filadhu.', enterPhone: 'Lakkoofsa bilbilaa nu qunnamuuf nuu kenni, ykn appii qofaa filadhu.',
    consentRequired: 'Gabaasa erguu keetii dura hayyamuu qabu.', reporterRequired: 'Muuxannoo mataa keetii gabaasaa jirtaa mee nuuf himi.',
    reportSaved: 'Gabaasni kee ergamee olkaa’ameera. Dhaabbata waliin hirmaachuu filatamaa miti.', reportLinkError: 'Gabaasni kee dhaabbata kanaan walitti hidhamuu hin dandeenye.',
    whoShouldSee: 'Gabaasa kana eenyutu argaa?', providerCapacity: 'Amma gargaarsa kennuu danda’an dhaabbota qofa siif agarsiina.',
    continueWithoutSharing: 'Hirmaachisaan itti fufi', shareWith: 'Waliin hirmaadhu', reviewSharing: 'Wanti dhaabbata kanaan hirmaamuu qabu ilaaliifi filadhu:',
    shareDescription: 'Ibsa gocha mudate', sharePhone: 'Lakkoofsa bilbilaa (Kan kenname yoo ta’e)', shareEvidence: 'Ragaan / Fakkaasaan', shareName: 'Maqaa kee (Kan kenname yoo ta’e)',
    agreeing: 'Hirmaachaa jira...', agreeShare: 'Hayyamii Hirmaadhu', cancel: 'Dhiisi', reportRecorded: 'Gabaasni kee nageenyaan olkaa’ameera.',
    copyCode: 'Garagalchi', copied: 'Garagalfame', recordWarning: 'Koodii kana fakkadhu ykn barreessi. Yoo dhabde deebistee hin argannu.',
    returnHome: 'Gara Jalqabaa Deebi’i', capacityAvailable: 'Dandeettii: Jiru', capacityLimited: 'Iddoo murtaa’e',
    providerLogin: 'Seensa Hojjetaa Dhaabbataa', providerLoginSubtitle: 'Hojjettoota NGO hayyamaman qofaaf.', supportingSafely: 'Dubartoota nagayaan gargaaruu.', providerPortal: 'Portaalii Dhaabbataa Wellness Journal', providerDescription: 'Hojjettoonni NGO fi bulchitootni hayyamaman daashboordii dhimma isaanii nagayaan eegdame dhageenyaan argachuu danda’u.',
    emailAddress: 'Teessoo imeelii', password: 'Jecha icciitii', login: 'Seeni', authenticating: 'Mirkannee jira...', backPublic: '← Gara Gabaasaa Seensaa Deebi’i',
    trackReports: 'Gabaasota hordofi', signUp: 'Galmaa’i', name: 'Maqaa', email: 'Imeeli', confirmPassword: 'Jecha icciitii mirkaneessi', createAccount: 'Herrega Uumi', pleaseWait: 'Mee eegi...', continueAnonymous: 'Maqaa malee itti fufi',
    sendCode: 'Koodii ergi', verificationCode: 'Koodii mirkaneessaa imeelii', resendCode: 'Koodii irra deebi’ii ergi', forgotPassword: 'Jecha icciitii dagattee?', backToLogin: 'Gara seensaatti deebi’i', resetPassword: 'Jecha icciitii haaromsi', newPassword: 'Jecha icciitii haaraa', otpSent: 'Koodiin teessoo kanaaf ergameera.', passwordResetSuccess: 'Jecha icciitii kee jijjiirte. Mee seeni.',
    faydaDemoButton: 'Mirkaneessa Fayda ilaali (Demo)',
    faydaDemoTitle: 'Mirkaneessa Fayda demo',
    faydaDemoDescription: 'Agarsiisni kun bakka mirkaneessi Fayda filannoo ta’e galmee gabaasaa keessatti itti dabalamu agarsiisa.',
    faydaDemoNotice: 'Demo qofa: Shukta Fayda waliin hin walqabne. Odeeffannoon eenyummaa hin gaafatamu, hin mirkaneeffamu, hin kuufamus.',
    signupSafety: 'Imeelii fayyadamuun dhimma kee hordofuuf si gargaara; garuu namni imeeli kee argatu ergaa keenya arguu danda’a. Nageenya olaanaaaf maqaa malee gabaasi.',
    acceptInvitation: 'Affeerraa fudhadhu', acceptInvitationSubtitle: 'Jecha icciitii herrega keetiif uumi.', invitationMissing: 'Tokkeen affeerraa hin jiru.', fullName: 'Maqaa guutuu', creatingAccount: 'Herrega uumaa jira...'
  },
}

let globalOverrides = {}

export async function loadGlobalTranslations() {
  try {
    const response = await fetch(`${API_URL}/translations`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!response.ok) {
      throw new Error(`Could not load translation overrides (${response.status}).`)
    }

    const overrides = await response.json()
    globalOverrides = Object.fromEntries(
      Object.entries(overrides).flatMap(([language, dictionary]) => {
        if (!translations[language] || !dictionary || typeof dictionary !== 'object' || Array.isArray(dictionary)) {
          return []
        }

        const validEntries = Object.entries(dictionary).filter(([key, value]) => (
          Object.hasOwn(translations[language], key) && typeof value === 'string'
        ))
        return validEntries.length ? [[language, Object.fromEntries(validEntries)]] : []
      }),
    )
  } catch (error) {
    console.error('Global translations could not be loaded; using bundled translations.', error)
  }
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
  return globalOverrides[language]?.[key] || translations[language]?.[key] || translations.EN[key] || key
}
