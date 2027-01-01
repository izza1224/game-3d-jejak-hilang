// Data Menu Warung Bakso Raka, Permintaan Khusus, & Penilaian Pesanan

export const BAKSO_MENUS = {
  bakso_biasa: {
    id: 'bakso_biasa',
    name: 'Bakso Biasa',
    price: 15000,
    icon: '🥣',
    desc: 'Bakso halus 4 butir + bihun & sawi'
  },
  bakso_besar: {
    id: 'bakso_besar',
    name: 'Bakso Besar',
    price: 20000,
    icon: '🍲',
    desc: 'Bakso urat jumbo 1 + bakso kecil 2'
  },
  bakso_daging: {
    id: 'bakso_daging',
    name: 'Bakso Daging',
    price: 22000,
    icon: '🥩',
    desc: 'Bakso urat + potongan daging sapi empuk'
  },
  mie_ayam_bakso: {
    id: 'mie_ayam_bakso',
    name: 'Mie Ayam Bakso',
    price: 18000,
    icon: '🍜',
    desc: 'Mie ayam gurih + 2 butir bakso + pangsit'
  }
};

export const BAKSO_MENU_LIST = Object.values(BAKSO_MENUS);

// Format ringkas permintaan khusus untuk tampil di kartu nota pelanggan
export function formatOrderSummary(order) {
  const menu = BAKSO_MENUS[order.menuId] || BAKSO_MENUS.bakso_biasa;
  const reqs = [];
  if (order.tidakPedas) reqs.push('Tidak pedas');
  else reqs.push('Pedas');
  if (order.tanpaKecap) reqs.push('Tanpa kecap');
  if (order.kuahBanyak) reqs.push('Kuah banyak');
  return `${menu.name} (${reqs.join(', ')})`;
}

// Evaluasi kecocokan mangkok racikan Raka terhadap pesanan pelanggan
export function evaluateServedDish(order, dish, patienceRatio = 1) {
  const menu = BAKSO_MENUS[order.menuId] || BAKSO_MENUS.bakso_biasa;
  const basePrice = menu.price;
  const mistakes = [];

  if (dish.menuId !== order.menuId) {
    mistakes.push(`pesan ${menu.name}, bukan ${(BAKSO_MENUS[dish.menuId]?.name || 'menu lain')}`);
  }

  // Cek permintaan pedas / tidak pedas
  if (order.tidakPedas && dish.pedas) {
    mistakes.push('minta tidak pedas malah dikasih sambal');
  } else if (!order.tidakPedas && !dish.pedas) {
    mistakes.push('kurang sambal pedas');
  }

  // Cek permintaan kecap
  if (order.tanpaKecap && dish.kecap) {
    mistakes.push('minta tanpa kecap tapi pakai kecap');
  }

  // Cek permintaan kuah banyak
  if (order.kuahBanyak && !dish.kuahBanyak) {
    mistakes.push('minta kuah banyak tapi kuahnya sedikit');
  }

  // Cek kemasan antar vs makan di tempat (bonus peringatan halus)
  if (order.isDelivery && !dish.isTakeaway) {
    mistakes.push('pesanan antar lupa dibungkus plastik');
  }

  if (mistakes.length === 0) {
    const tip = patienceRatio > 0.6 ? 5000 : patienceRatio > 0.3 ? 3000 : 1000;
    return {
      perfect: true,
      paid: basePrice,
      tip,
      total: basePrice + tip,
      mistakes,
      reaction:
        patienceRatio > 0.55
          ? 'Mantap, pas banget rasanya! Nih uangnya sekalian tip ya, Mas.'
          : 'Alhamdulillah pas sesuai pesanan, makasih ya Mas Raka.'
    };
  }

  const wrongMain = dish.menuId !== order.menuId;
  const mult = wrongMain ? 0.35 : mistakes.length >= 2 ? 0.45 : 0.6;
  const paid = Math.round((basePrice * mult) / 500) * 500;
  return {
    perfect: false,
    paid,
    tip: 0,
    total: paid,
    mistakes,
    reaction: `Aduh Mas, ini ${mistakes[0]}... bayarnya kepotong dikit ya.`
  };
}
