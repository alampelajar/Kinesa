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

  // Huruf A-Z BISINDO (mengacu pada Alfabet Isyarat Indonesia / GERKATIN)
  { label: 'A', category: 'LETTERS', handsRequired: 2, instruction: 'Temukan ujung kedua telunjuk di atas membentuk puncak segitiga, kedua ibu jari bertemu horizontal di bawah.' },
  { label: 'B', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk tangan kiri tegak lurus; jari tangan kanan (telunjuk, tengah, ibu jari) menempel di sisi samping membentuk huruf B.' },
  { label: 'C', category: 'LETTERS', handsRequired: 1, instruction: 'Lengkungkan telapak dan jari 1 tangan membentuk huruf C.' },
  { label: 'D', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk tangan kiri tegak; ibu jari & telunjuk tangan kanan melengkung menempel di ujung atas & bawah membentuk huruf D.' },
  { label: 'E', category: 'LETTERS', handsRequired: 2, instruction: 'Tangan kiri membentuk lengkungan C, lalu ujung telunjuk tangan kanan menyentuh bagian tengah dalam huruf C.' },
  { label: 'F', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk tangan kiri tegak; telunjuk & jari tengah tangan kanan melintang horizontal di bagian atasnya.' },
  { label: 'G', category: 'LETTERS', handsRequired: 2, instruction: 'Kepalkan kedua tangan lalu tumpuk kepalan tangan kanan di atas kepalan tangan kiri.' },
  { label: 'H', category: 'LETTERS', handsRequired: 2, instruction: 'Kedua telunjuk tegak sejajar dihubungkan di bagian tengah membentuk huruf H.' },
  { label: 'I', category: 'LETTERS', handsRequired: 1, instruction: 'Acungkan jari kelingking tegak lurus pada 1 tangan, jari lainnya mengepal.' },
  { label: 'J', category: 'LETTERS', handsRequired: 1, instruction: 'Acungkan jari kelingking lalu gerakkan melengkung ke bawah membentuk huruf J.', isDynamic: true },
  { label: 'K', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk tangan kiri tegak; kepalan tangan kanan dengan jari menekuk menempel di sisi tengah telunjuk kiri.' },
  { label: 'L', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk tegak ke atas dan ibu jari lurus ke samping membentuk huruf L (1 tangan).' },
  { label: 'M', category: 'LETTERS', handsRequired: 2, instruction: 'Buka 5 jari telapak tangan belakang, lalu tempelkan 3 jari (telunjuk, tengah, manis) tegak ke atas di depannya.' },
  { label: 'N', category: 'LETTERS', handsRequired: 2, instruction: 'Buka 5 jari telapak tangan belakang, lalu tempelkan 2 jari (telunjuk & tengah) tegak ke atas di depannya.' },
  { label: 'O', category: 'LETTERS', handsRequired: 1, instruction: 'Temukan ujung ibu jari dan jari lainnya membentuk lingkaran O (1 tangan).' },
  { label: 'P', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk tangan kiri tegak; ibu jari & telunjuk tangan kanan membentuk lengkungan di bagian atasnya.' },
  { label: 'Q', category: 'LETTERS', handsRequired: 2, instruction: 'Tangan kiri membentuk lingkaran O; telunjuk tangan kanan menyentuh bagian bawah lingkaran.' },
  { label: 'R', category: 'LETTERS', handsRequired: 1, instruction: 'Temukan ujung ibu jari dan jari tengah seperti gerakan menjentikkan jari (1 tangan).' },
  { label: 'S', category: 'LETTERS', handsRequired: 2, instruction: 'Bentuk lengkungan C kecil pada kedua tangan lalu tumpuk atas-bawah membentuk huruf S.' },
  { label: 'T', category: 'LETTERS', handsRequired: 2, instruction: 'Telunjuk tangan kiri tegak; telunjuk tangan kanan melintang horizontal tepat di atas ujungnya.' },
  { label: 'U', category: 'LETTERS', handsRequired: 1, instruction: 'Acungkan ibu jari dan jari kelingking terbuka ke atas membentuk huruf U, 3 jari tengah mengepal.' },
  { label: 'V', category: 'LETTERS', handsRequired: 1, instruction: 'Telunjuk dan jari tengah tegak terbuka lebar membentuk huruf V (1 tangan).' },
  { label: 'W', category: 'LETTERS', handsRequired: 2, instruction: 'Kedua tangan membentuk pose U (ibu jari & kelingking terbuka), lalu temukan kedua ujung ibu jari di tengah.' },
  { label: 'X', category: 'LETTERS', handsRequired: 2, instruction: 'Silangkan kedua jari telunjuk di depan dada membentuk tanda X.' },
  { label: 'Y', category: 'LETTERS', handsRequired: 2, instruction: 'Tangan kiri membentuk pose U (ibu jari & kelingking terbuka), lalu telunjuk tangan kanan menempel di bawahnya.' },
  { label: 'Z', category: 'LETTERS', handsRequired: 1, instruction: 'Tekuk telapak tangan mendatar di atas dan pergelangan miring membentuk huruf Z (atau gambar pola Z di udara).', isDynamic: true },
]

export function getSignList(system: SignSystem, category: SignCategory): SignGuide[] {
  const list = system === 'SIBI' ? SIBI_SIGNS : BISINDO_SIGNS
  if (category === 'ALL') return list
  return list.filter((item) => item.category === category)
}
