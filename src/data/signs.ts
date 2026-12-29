export type SignSystem = 'SIBI' | 'BISINDO'
export type SignCategory = 'ALL' | 'LETTERS' | 'NUMBERS'

export interface SignGuide {
  label: string
  category: 'LETTERS' | 'NUMBERS'
  handsRequired: 1 | 2
  instruction: string
  isDynamic?: boolean
}

export const SIBI_SIGNS: SignGuide[] = [
  // Angka 0-9 (1 Tangan)
  { label: '0', category: 'NUMBERS', handsRequired: 1, instruction: 'Temukan semua ujung jari dengan ibu jari membentuk lingkaran (O).' },
  { label: '1', category: 'NUMBERS', handsRequired: 1, instruction: 'Acungkan jari telunjuk lurus ke atas, jari lain mengepal.' },
  { label: '2', category: 'NUMBERS', handsRequired: 1, instruction: 'Acungkan telunjuk dan jari tengah membentuk huruf V.' },
  { label: '3', category: 'NUMBERS', handsRequired: 1, instruction: 'Acungkan ibu jari, telunjuk, dan jari tengah terbuka.' },
  { label: '4', category: 'NUMBERS', handsRequired: 1, instruction: 'Acungkan 4 jari (telunjuk sampai kelingking) terbuka, ibu jari menekuk.' },
  { label: '5', category: 'NUMBERS', handsRequired: 1, instruction: 'Buka seluruh 5 jari tangan lebar menghadap kamera.' },
  { label: '6', category: 'NUMBERS', handsRequired: 1, instruction: 'Temukan ujung ibu jari dengan kelingking; telunjuk, tengah, manis tegak.' },
  { label: '7', category: 'NUMBERS', handsRequired: 1, instruction: 'Temukan ujung ibu jari dengan jari manis; 3 jari lain tegak.' },
  { label: '8', category: 'NUMBERS', handsRequired: 1, instruction: 'Temukan ujung ibu jari dengan jari tengah; 3 jari lain tegak.' },
  { label: '9', category: 'NUMBERS', handsRequired: 1, instruction: 'Temukan ujung ibu jari dengan telunjuk; tengah, manis, kelingking tegak.' },

  // Huruf A-Z (1 Tangan)
  { label: 'A', category: 'LETTERS', handsRequired: 1, instruction: 'Kepalkan 4 jari rapat, ibu jari menempel tegak di sisi samping telunjuk.' },
  { label: 'B', category: 'LETTERS', handsRequired: 1, instruction: '4 jari lurus rapat ke atas, ibu jari dilipat melintang ke telapak.' },
  { label: 'C', category: 'LETTERS', handsRequired: 1, instruction: 'Lengkungkan semua jari dan ibu jari membentuk huruf C.' },
  { label: 'D', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk tegak lurus, ujung ibu jari menyentuh jari tengah membentuk lingkaran.' },
  { label: 'E', category: 'LETTERS', handsRequired: 1, instruction: 'Tekuk keempat jari ke arah telapak, ibu jari dilipat di bawahnya.' },
  { label: 'F', category: 'LETTERS', handsRequired: 1, instruction: 'Ujung ibu jari & telunjuk bertemu melingkar, 3 jari lain terbuka tegak.' },
  { label: 'G', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan ibu jari mengarah horizontal ke samping, jari lain mengepal.' },
  { label: 'H', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan jari tengah rapat mengarah horizontal ke samping.' },
  { label: 'I', category: 'LETTERS', handsRequired: 1, instruction: 'Acungkan kelingking tegak lurus, jari lain mengepal.' },
  { label: 'J', category: 'LETTERS', handsRequired: 1, instruction: 'Posisi seperti I lalu gerakkan kelingking melengkung membentuk J.', isDynamic: true },
  { label: 'K', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan jari tengah tegak terbuka (V), ibu jari menyentuh sisi jari tengah.' },
  { label: 'L', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk tegak ke atas dan ibu jari lurus ke samping membentuk huruf L.' },
  { label: 'M', category: 'LETTERS', handsRequired: 1, instruction: 'Kepalkan tangan dengan ibu jari diselipkan di bawah 3 jari (telunjuk-manis).' },
  { label: 'N', category: 'LETTERS', handsRequired: 1, instruction: 'Kepalkan tangan dengan ibu jari diselipkan di bawah 2 jari (telunjuk & tengah).' },
  { label: 'O', category: 'LETTERS', handsRequired: 1, instruction: 'Temukan ujung semua jari dengan ibu jari membentuk huruf O.' },
  { label: 'P', category: 'LETTERS', handsRequired: 1, instruction: 'Seperti huruf K tetapi pergelangan diarahkan menunduk ke bawah.' },
  { label: 'Q', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan ibu jari mengarah ke bawah, jari lain mengepal.' },
  { label: 'R', category: 'LETTERS', handsRequired: 1, instruction: 'Silangkan jari tengah di belakang jari telunjuk, jari lain mengepal.' },
  { label: 'S', category: 'LETTERS', handsRequired: 1, instruction: 'Kepalkan tangan rapat, ibu jari melintang di depan jari-jari.' },
  { label: 'T', category: 'LETTERS', handsRequired: 1, instruction: 'Selipkan ibu jari di bawah jari telunjuk, lengkungkan jari telunjuk memeluk di atas ujung ibu jari, 3 jari lainnya mengepal.' },
  { label: 'U', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan jari tengah tegak rapat (menempel), jari lain mengepal.' },
  { label: 'V', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan jari tengah tegak terbuka membentuk huruf V.' },
  { label: 'W', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk, jari tengah, dan jari manis tegak terbuka membentuk W.' },
  { label: 'X', category: 'LETTERS', handsRequired: 1, instruction: 'Tekuk jari telunjuk seperti kait, jari lain mengepal.' },
  { label: 'Y', category: 'LETTERS', handsRequired: 1, instruction: 'Acungkan ibu jari dan kelingking terbuka, 3 jari tengah mengepal.' },
  { label: 'Z', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk tegak lalu gambar pola huruf Z di udara.', isDynamic: true },
]

export const BISINDO_SIGNS: SignGuide[] = [
  // Angka 0-9 (0-5 satu tangan, 6-9 dua tangan)
  { label: '0', category: 'NUMBERS', handsRequired: 1, instruction: 'Bentuk lingkaran O dengan jari dan ibu jari pada 1 tangan.' },
  { label: '1', category: 'NUMBERS', handsRequired: 1, instruction: 'Acungkan 1 jari (telunjuk) pada satu tangan.' },
  { label: '2', category: 'NUMBERS', handsRequired: 1, instruction: 'Acungkan 2 jari (telunjuk & tengah) pada satu tangan.' },
  { label: '3', category: 'NUMBERS', handsRequired: 1, instruction: 'Acungkan 3 jari terbuka pada satu tangan.' },
  { label: '4', category: 'NUMBERS', handsRequired: 1, instruction: 'Acungkan 4 jari (tanpa ibu jari) pada satu tangan.' },
  { label: '5', category: 'NUMBERS', handsRequired: 1, instruction: 'Buka seluruh 5 jari pada satu tangan.' },
  { label: '6', category: 'NUMBERS', handsRequired: 2, instruction: 'Satu tangan buka 5 jari + tangan satunya acungkan 1 jari.' },
  { label: '7', category: 'NUMBERS', handsRequired: 2, instruction: 'Satu tangan buka 5 jari + tangan satunya acungkan 2 jari.' },
  { label: '8', category: 'NUMBERS', handsRequired: 2, instruction: 'Satu tangan buka 5 jari + tangan satunya acungkan 3 jari.' },
  { label: '9', category: 'NUMBERS', handsRequired: 2, instruction: 'Satu tangan buka 5 jari + tangan satunya acungkan 4 jari.' },

  // Huruf A-Z BISINDO (campuran 1 tangan & 2 tangan)
  { label: 'A', category: 'LETTERS', handsRequired: 2, instruction: 'Temukan ujung kedua telunjuk membentuk puncak segitiga, ibu jari bertemu di bawah.' },
  { label: 'B', category: 'LETTERS', handsRequired: 2, instruction: 'Satu telunjuk tegak lurus, tangan satunya melengkungkan 3 jari menempel di sisi samping.' },
  { label: 'C', category: 'LETTERS', handsRequired: 1, instruction: 'Lengkungkan telapak dan jari 1 tangan membentuk huruf C.' },
  { label: 'D', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk satu tangan tegak, telunjuk & ibu jari tangan lain melengkung membentuk perut D.' },
  { label: 'E', category: 'LETTERS', handsRequired: 1, instruction: 'Acungkan 3 jari (telunjuk, tengah, manis) horizontal ke samping membentuk 3 garis E.' },
  { label: 'F', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk satu tangan tegak, dua jari tangan lain menempel horizontal di atasnya.' },
  { label: 'G', category: 'LETTERS', handsRequired: 2, instruction: 'Kepalkan kedua tangan lalu tempelkan satu kepalan di atas kepalan lainnya.' },
  { label: 'H', category: 'LETTERS', handsRequired: 2, instruction: 'Kedua telunjuk tegak sejajar dihubungkan oleh ibu jari di tengah membentuk H.' },
  { label: 'I', category: 'LETTERS', handsRequired: 1, instruction: 'Acungkan jari kelingking tegak lurus pada 1 tangan.' },
  { label: 'J', category: 'LETTERS', handsRequired: 1, instruction: 'Acungkan kelingking lalu lengkungkan ke bawah membentuk J.', isDynamic: true },
  { label: 'K', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk satu tangan tegak, telunjuk & jari tengah tangan lain menyentuh di tengahnya.' },
  { label: 'L', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk tegak ke atas dan ibu jari ke samping membentuk L (1 tangan).' },
  { label: 'M', category: 'LETTERS', handsRequired: 2, instruction: '3 jari (telunjuk, tengah, manis) menghadap bawah menempel di telapak tangan satunya.' },
  { label: 'N', category: 'LETTERS', handsRequired: 2, instruction: '2 jari (telunjuk & tengah) menghadap bawah menempel di telapak tangan satunya.' },
  { label: 'O', category: 'LETTERS', handsRequired: 1, instruction: 'Temukan ujung ibu jari dan jari lain membentuk lingkaran O (1 tangan).' },
  { label: 'P', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk satu tangan tegak, tangan lain membentuk lengkungan di bagian atasnya.' },
  { label: 'Q', category: 'LETTERS', handsRequired: 2, instruction: 'Satu tangan membentuk O, telunjuk tangan satunya menyentuh bagian bawah lingkaran.' },
  { label: 'R', category: 'LETTERS', handsRequired: 1, instruction: 'Silangkan jari tengah dan telunjuk pada 1 tangan (atau versi 2 tangan).' },
  { label: 'S', category: 'LETTERS', handsRequired: 2, instruction: 'Kaitkan kedua jari telunjuk saling melengkung membentuk huruf S.' },
  { label: 'T', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk satu tangan tegak, telunjuk tangan lain melintang horizontal di atas ujungnya.' },
  { label: 'U', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan jari tengah tegak terbuka/melengkung seperti U (1 tangan).' },
  { label: 'V', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan jari tengah tegak terbuka lebar membentuk huruf V (1 tangan).' },
  { label: 'W', category: 'LETTERS', handsRequired: 2, instruction: 'Temukan kedua ibu jari/telunjuk dengan jari terbuka membentuk huruf W.' },
  { label: 'X', category: 'LETTERS', handsRequired: 2, instruction: 'Silangkan kedua jari telunjuk di depan dada membentuk tanda X.' },
  { label: 'Y', category: 'LETTERS', handsRequired: 2, instruction: 'Satu tangan membentuk V, telunjuk tangan lain menempel di bawahnya membentuk Y.' },
  { label: 'Z', category: 'LETTERS', handsRequired: 1, instruction: 'Gambar pola huruf Z menggunakan jari telunjuk di udara.', isDynamic: true },
]

export function getSignList(system: SignSystem, category: SignCategory): SignGuide[] {
  const list = system === 'SIBI' ? SIBI_SIGNS : BISINDO_SIGNS
  if (category === 'ALL') return list
  return list.filter((item) => item.category === category)
}
