/**
 * Detects synthetic/mock test fixture names so real user names are displayed instead.
 */
export function isSyntheticPlaceholderName(name = '') {
  return /\bsynthetic\b|aquapay\s+person/i.test(String(name || '').trim())
}

export function resolveActualPersonName(...candidates) {
  for (const candidate of candidates) {
    const trimmed = String(candidate || '').trim()
    if (trimmed && !isSyntheticPlaceholderName(trimmed)) {
      return trimmed
    }
  }
  return ''
}

/**
 * Builds personalized English, Hindi, and Gujarati video KYC consent scripts.
 */
export function extractAadhaarLast4(aadhaarMasked = '') {
  const digits = String(aadhaarMasked || '').replace(/\D/g, '')
  return digits.length >= 4 ? digits.slice(-4) : '[Aadhaar Last 4]'
}

export function buildConsentScripts({
  applicantName = '',
  aadhaarMasked = '',
  panNumber = '',
  panMasked = '',
} = {}) {
  const name = resolveActualPersonName(applicantName) || '[Full Name]'
  const aadhaar = extractAadhaarLast4(aadhaarMasked)
  const pan = String(panNumber || panMasked || '').trim() || '[PAN Number]'

  const enText = `My name is ${name}, my Aadhaar number is ${aadhaar}. My PAN card number is ${pan}. I want to use NYRO. I will ensure I collect all KYC documents from customers for every transaction. I take full responsibility for any fraudulent activity under my ID and will provide required documents for any chargebacks.`

  const hiText = `मेरा नाम ${name} है, मेरा आधार नंबर ${aadhaar} है। मेरा पैन कार्ड नंबर ${pan} है। मैं NYRO का उपयोग करना चाहता हूँ। मैं सुनिश्चित करूँगा कि प्रत्येक लेन-देन में ग्राहक से सभी केवाईसी दस्तावेज़ लूँ। मेरी आईडी के तहत किसी भी धोखाधड़ी की पूरी जिम्मेदारी मेरी होगी।`

  const guText = `મારું નામ ${name} છે, મારો આધાર નંબર ${aadhaar} છે. મારો પાન કાર્ડ નંબર ${pan} છે. હું NYRO નો ઉપયોગ કરવા માંગુ છું. હું ખાતરી કરીશ કે દરેક ટ્રાન્ઝેક્શનમાં ગ્રાહક પાસેથી તમામ KYC દસ્તાવેજો લઈશ. મારી ID હેઠળ થતી કોઈપણ છેતરપિંડી માટે સંપૂર્ણ જવાબદારી મારી રહેશે.`

  return {
    values: { name, aadhaar, pan },
    scripts: [
      {
        id: 'en',
        code: 'GB',
        lang: 'en-IN',
        badgeStyle: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
        header: 'ENGLISH — READ ALOUD ON CAMERA',
        shortLabel: 'English',
        text: enText,
        parts: [
          '"My name is ',
          { highlight: name },
          ', my Aadhaar number is ',
          { highlight: aadhaar },
          '. My PAN card number is ',
          { highlight: pan },
          '. I want to use NYRO. I will ensure I collect all KYC documents from customers for every transaction. I take full responsibility for any fraudulent activity under my ID and will provide required documents for any chargebacks."',
        ],
      },
      {
        id: 'hi',
        code: 'IN',
        lang: 'hi-IN',
        badgeStyle: { backgroundColor: '#fef3c7', color: '#b45309' },
        header: 'हिंदी — ज़ोर से पढ़ें',
        shortLabel: 'हिंदी',
        text: hiText,
        parts: [
          '"मेरा नाम ',
          { highlight: name },
          ' है, मेरा आधार नंबर ',
          { highlight: aadhaar },
          ' है। मेरा पैन कार्ड नंबर ',
          { highlight: pan },
          ' है। मैं NYRO का उपयोग करना चाहता हूँ। मैं सुनिश्चित करूँगा कि प्रत्येक लेन-देन में ग्राहक से सभी केवाईसी दस्तावेज़ लूँ। मेरी आईडी के तहत किसी भी धोखाधड़ी की पूरी जिम्मेदारी मेरी होगी।"',
        ],
      },
      {
        id: 'gu',
        code: 'IN',
        lang: 'gu-IN',
        badgeStyle: { backgroundColor: '#d1fae5', color: '#047857' },
        header: 'ગુજરાતી — જોરથી વાંચો',
        shortLabel: 'ગુજરાતી',
        text: guText,
        parts: [
          '"મારું નામ ',
          { highlight: name },
          ' છે, મારો આધાર નંબર ',
          { highlight: aadhaar },
          ' છે. મારો પાન કાર્ડ નંબર ',
          { highlight: pan },
          ' છે. હું NYRO નો ઉપયોગ કરવા માંગુ છું. હું ખાતરી કરીશ કે દરેક ટ્રાન્ઝેક્શનમાં ગ્રાહક પાસેથી તમામ KYC દસ્તાવેજો લઈશ. મારી ID હેઠળ થતી કોઈપણ છેતરપિંડી માટે સંપૂર્ણ જવાબદારી મારી રહેશે."',
        ],
      },
    ],
  }
}
