'use strict';

/**
 * 予約の優先順位
 * @typedef {'priority-earlier' | 'priority-later' | 'priority-none'} ReservationPriority
 */

/**
 * 予約の並び順を統一する
 * 開始日時 → 終了日時 → 部署ID
 * @param {reservationData} a
 * @param {reservationData} b
 * @returns {number}
 */
function compareReservations(a, b) {
  return (
    new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime() ||
    new Date(a.endDateTime).getTime() - new Date(b.endDateTime).getTime() ||
    a.departmentId.localeCompare(b.departmentId, 'ja')
  );
}

/**
 * 2つの予約期間が重複しているか判定する
 * @param {reservationData} a
 * @param {reservationData} b
 * @returns {boolean}
 */
function hasOverlap(a, b) {
  const aStart = new Date(a.startDateTime).getTime();
  const aEnd = new Date(a.endDateTime).getTime();
  const bStart = new Date(b.startDateTime).getTime();
  const bEnd = new Date(b.endDateTime).getTime();

  return aStart < bEnd && bStart < aEnd;
}

/**
 * 予約ごとの優先順位を判定する
 * @param {reservationData[]} itemReservations
 * @returns {Map<string, ReservationPriority>}
 */
function getReservationPriorityMap(itemReservations) {
  /** @type {Map<string, ReservationPriority>} */
  const priorityMap = new Map();

  const visited = new Set();

  for (let i = 0; i < itemReservations.length; i++) {
    if (visited.has(i)) continue;

    // 重複している予約を同じグループにまとめる
    /** @type {number[]} */
    const group = [];

    const queue = [i];
    visited.add(i);

    let queueIndex = 0;

    while (queueIndex < queue.length) {
      const currentIndex = queue[queueIndex++];
      group.push(currentIndex);

      for (let j = 0; j < itemReservations.length; j++) {
        if (visited.has(j)) continue;

        if (hasOverlap(itemReservations[currentIndex], itemReservations[j])) {
          visited.add(j);
          queue.push(j);
        }
      }
    }

    // 重複がなければ緑
    if (group.length === 1) {
      const reservation = itemReservations[group[0]];
      priorityMap.set(reservation.reservationId, 'priority-none');
      continue;
    }

    // 現在の配列順で最初の予約を青にする
    const winnerIndex = Math.min(...group);

    // それ以外の予約はピンク
    for (const index of group) {
      const reservation = itemReservations[index];

      priorityMap.set(reservation.reservationId, index === winnerIndex ? 'priority-earlier' : 'priority-later');
    }
  }

  return priorityMap;
}
