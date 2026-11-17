// 厳格モード宣言
'use strict';

// 予約データ構造
// {
//   reservationId: "...",
//   equipmentId: "EQ001",
//   department: "...",
//   startDateTime: "...",
//   endDateTime: "..."
// }

// 備品マスタ構造
//  const EQUIPMENT_MASTER = [
//    {
//      id: 'EQ001',
//      name: '備品1',
//      status: 'available'
//    }
//];

window.addEventListener(
  'storage',
  () => {
    setupEquipmentSelect();
  }
);

// 予約データ
let editingReservationId = null;
// 予約データを格納する配列
const reservations = [];
// 予約する備品
const equipmentIdSelect = document.getElementById('equipmentIdSelect');
// 利用部署
const departmentInput = document.getElementById('department');
// 利用開始日時
const startDateTimeInput = document.getElementById('startDateTime');
// 利用終了日時
const endDateTimeInput = document.getElementById('endDateTime');
// 予約追加ボタン
const addBtn = document.getElementById('addBtn');
// 予約印刷ボタン
const printBtn = document.getElementById('printBtn');
// 予約件数
const reservationCount = document.getElementById('reservationCount');
// 重複備品数
const duplicateItemCount = document.getElementById('duplicateItemCount');
// 予約状況表示要素
const duplicateList =  document.getElementById('duplicateList');
// 予約一覧表示要素
const equipmentList = document.getElementById('equipmentList');
// 備品マスタ
const EQUIPMENT_STORAGE_KEY = 'equipmentMaster';

// 備品マスタをロード(一時的に使用)
function getEquipments() {
    return EQUIPMENT_MASTER;
}

/*一時的に回避→設計ミスかも
//備品マスタをローカルストレージから取得する
function getEquipments() {

  const data =
    localStorage.getItem(EQUIPMENT_STORAGE_KEY);

  if (!data) return [];

  return JSON.parse(data);

}
*/

/*誰からも呼ばれていないので削除予定
*function getAvailableEquipments() {
*    return getEquipments().filter(
*        item => item.status === 'available'
*    );
*}
*/

/* 予約データをローカルストレージに保存する */
function saveReservations() {
  localStorage.setItem(
    'equipmentReservations',
    JSON.stringify(reservations)
  );
}

/* 予約データをローカルストレージから読み込む */
function loadReservations() {

  reservations.length = 0;
  const savedData = localStorage.getItem(
      'equipmentReservations'
    );

  if (!savedData) {
    return;
  }
  try {
    const parsedData = JSON.parse(savedData);

    parsedData.forEach(item => {
      if (!item.reservationId) {
          item.reservationId = crypto.randomUUID();
      }
      reservations.push(item);
    });
  } catch (error) {
    console.error(
      '予約データの読み込みに失敗しました',
      error
    );
  }
}

/* 備品選択肢をセットアップする */
function setupEquipmentSelect() {

  equipmentIdSelect.innerHTML = '<option value="">選択してください</option>';
  const equipments = getEquipments();

  /*debug用
  console.log(equipments);
  console.log(Array.isArray(equipments));
  */

  equipments.forEach(item => {

    const option = document.createElement('option');

    option.value = item.id;
    option.textContent = item.name;

    if (item.status !== 'available') {
      option.disabled = true;

      let statusLabel = '利用停止';

      if (item.status === 'repair') {
        statusLabel = '修理中';
      }
      option.textContent =
        `${item.name}（${statusLabel}）`;
    }
    equipmentIdSelect.appendChild(option);
  });
}

/* 日時をフォーマットする */
function formatDateTime(value) {
  if (!value) return '-';

  const date = new Date(value);

  return `${date.getFullYear()}
         /${String(date.getMonth() + 1).padStart(2, '0')}
         /${String(date.getDate()).padStart(2, '0')}
          ${String(date.getHours()).padStart(2, '0')}
         :${String(date.getMinutes()).padStart(2, '0')}`;
}

/* 予約の重複を判定する */
function hasOverlap(current, other) {

  const currentStart = new Date(current.startDateTime).getTime();
  const currentEnd = new Date(current.endDateTime).getTime();
  const otherStart = new Date(other.startDateTime).getTime();
  const otherEnd = new Date(other.endDateTime).getTime();

  return currentStart < otherEnd && otherStart < currentEnd;
}

/* 予約の重複情報を取得する
* reservation: 現在の予約オブジェクト
* equipmentId: 備品ID
* return: 重複情報の配列
*/
function getOverlapInfos(reservation, equipmentId) {

  const overlapInfos = reservations
    .filter((item) =>
      item !== reservation &&
      item.equipmentId === equipmentId &&
      hasOverlap(reservation, item)
    )
    .map((item) => {
      const overlapStart = new Date(
        Math.max(
          new Date(reservation.startDateTime).getTime(),
          new Date(item.startDateTime).getTime()
        )
      );
      const overlapEnd = new Date(
        Math.min(
          new Date(reservation.endDateTime).getTime(),
          new Date(item.endDateTime).getTime()
        )
      );
      return {
        department: item.department,
        startDateTime: item.startDateTime,
        endDateTime: item.endDateTime,
        overlapStart,
        overlapEnd
      };
    })
  .sort((a, b) => {
      const startDiff =
          new Date(a.startDateTime) -
          new Date(b.startDateTime);
  
      if (startDiff !== 0) {
          return startDiff;
      }
  
      const endDiff =
          new Date(a.endDateTime) -
          new Date(b.endDateTime);
  
      if (endDiff !== 0) {
          return endDiff;
      }
  
      return a.department.localeCompare(
          b.department,
          'ja'
      );
  })
  return overlapInfos;
}

/* 予約の優先順位を判定する
* reservation: 現在の予約オブジェクト
* equipmentId: 備品ID
* return: 'earlier' または 'later'
*/
function getReservationPriority(reservation, equipmentId) {

  const sameEquipmentReservations = reservations.filter(
    (item) => item.equipmentId === equipmentId
  );

  const earlier = sameEquipmentReservations.filter((item) => {
    return (
      hasOverlap(reservation, item) &&
      new Date(item.startDateTime).getTime() < new Date(reservation.startDateTime).getTime()
    );
  });

  if (earlier.length > 0) {
    return 'later';
  }

  const sameStart = sameEquipmentReservations.filter((item) => {
    return (
      hasOverlap(reservation, item) &&
      new Date(item.startDateTime).getTime() ===
        new Date(reservation.startDateTime).getTime()
    );
  });

  if (sameStart.length > 0 && sameStart[0] !== reservation) {
    return 'later';
  }

  return 'earlier';
}

/* 予約の重複情報を表示する
* reservation: 現在の予約オブジェクト
* equipmentId: 備品ID
* return: 重複情報のHTML文字列
*/
function getOverlapMemo(reservation, equipmentId) {

  const overlapInfos =
    getOverlapInfos(reservation, equipmentId);

  if (overlapInfos.length === 0) {
    return '✅ 利用予定';
  }

  let html = `<span class="warning-icon">⚠</span> 重複 ${overlapInfos.length}件<br>`;

  overlapInfos.forEach((item) => {
    html += `<br>
      ・⇔<span class="adjust-department">${item.department}</span>と重複している日時<br>
      ${formatDateTime(item.overlapStart)}
      ～${formatDateTime(item.overlapEnd)}<br>
    `;
  });

  return html;
}

/*
 * datetime-local 用
 * 現在時刻を10分単位に切り上げ
 */
function formatDateTime10Min(date = new Date()) {

  const d = new Date(date);

  d.setSeconds(0);
  d.setMilliseconds(0);
  d.setMinutes(Math.ceil(d.getMinutes() / 10) * 10);

  if (d.getMinutes() === 60) {
    d.setHours(d.getHours() + 1);
    d.setMinutes(0);
  }

  const year = d.getFullYear();
  const month = String( d.getMonth() + 1 ).padStart(2, '0');
  const day = String( d.getDate() ).padStart(2, '0');
  const hours = String( d.getHours() ).padStart(2, '0');
  const minutes = String( d.getMinutes() ).padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/*
 * 初期日時設定
 */
function setDefaultDateTime() {

  const start = new Date();
  const end = new Date(start);

  end.setHours(end.getHours() + 1);
  startDateTimeInput.value = formatDateTime10Min(start);
  endDateTimeInput.value = formatDateTime10Min(end);
}

/* 予約一覧を表示する */
function renderList() {

  reservationCount.textContent = String(reservations.length);

  const equipmentData = getEquipments();

  // 重複している備品を取得
  const duplicateEquipments = equipmentData.filter((equipment) => {
    const itemReservations = reservations.filter(reservation =>
      reservation.equipmentId === equipment.id
    );
    return itemReservations.some((reservation) => {
      return itemReservations.some((other) => {
        return reservation !== other && hasOverlap(reservation, other);
      });
    });
  });

  // 件数表示
  duplicateItemCount.textContent = `${duplicateEquipments.length}`;

  // 予約備品名一覧表示
  let duplicateDetails = [];

  if (duplicateEquipments.length === 0) {
    if (duplicateList) {
      duplicateList.textContent = 'なし';
    }
  } else {
    duplicateDetails = duplicateEquipments.map((equipment) => {
      const itemReservations = reservations.filter(
        reservation => reservation.equipmentId === equipment.id
      );

      const overlaps = [];

      itemReservations.forEach((reservation, index) => {
        itemReservations
          .slice(index + 1)
          .forEach((other) => {
            if (hasOverlap(reservation, other)) {

              const pair = [
                reservation.department,
                other.department
              ]
                .sort((a, b) => a.localeCompare(b, 'ja'))
                .join('⇔');

              overlaps.push(pair);
            }
          });
      });
      return `● ${getEquipmentName(equipment.id)}<br>（${[...new Set(overlaps)].join('）<br>（')}）`;
    });

    if (duplicateList) {
      duplicateList.innerHTML = duplicateDetails.join('<br>');
    }else {
      console.error('duplicateList要素が見つかりません。');
    } 

    // 備品名一覧表示
    if (reservations.length === 0) {
      equipmentList.innerHTML = `
        <article class="equipment-card empty-card">
          <h3>予約はまだありません</h3>
          <p>上のフォームから備品を選んで、開始日時と終了日時を指定してください。</p>
        </article>
      `;
      return;
    }
  }

  const items = equipmentData.map(
    (equipment) => {const itemReservations = reservations.filter(
      reservation => reservation.equipmentId === equipment.id
    )
    .sort((a, b) => {
        const startDiff = new Date(a.startDateTime) - new Date(b.startDateTime);
        if (startDiff !== 0) {
            return startDiff;
        }
        const endDiff = new Date(a.endDateTime) - new Date(b.endDateTime);
        if (endDiff !== 0) {
            return endDiff;
        }
        return a.department.localeCompare(
            b.department,
            'ja'
        );
    })

    let previousDepartment = null;

    return `
    <article class="equipment-card">
      <div class="equipment-header">
        <h3>${equipment.name}</h3>
        <span class="equipment-badge">${itemReservations.length}件</span>
      </div>
      <div class="equipment-table-wrap">
        <table class="reservation-table">
          <thead>
            <tr>
              <th>利用部署</th>
              <th>開始日時</th>
              <th>終了日時</th>
              <th>備考</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
          ${
            itemReservations.length > 0
              ? itemReservations
                  .map((reservation) => {
                    const departmentChange = previousDepartment && previousDepartment !== reservation.department
                        ? 'department-change'
                        : '';
                    previousDepartment = reservation.department;
                    const priority = getReservationPriority(reservation, equipment.id);

                    const rowClass = priority === 'earlier' ? 'priority-earlier' : 'priority-later';
/*inLine編集 step1 Start*/
                    const isOtherEditing =
                        editingReservationId !== null &&
                        editingReservationId !== reservation.reservationId;

                  if (editingReservationId === reservation.reservationId) {
                    const departmentOptions =[{name: '生涯学習課', value: '生涯学習課'},
                                              {name: '総務課', value: '総務課'},
                                              {name: '危機管理対策室', value: '危機管理対策室'},
                                              {name: 'まちづくり課', value: 'まちづくり課'},
                                              {name: '住民環境課', value: '住民環境課'},
                                              {name: '子育て支援課', value: '子育て支援課'},
                                              {name: '福祉介護課', value: '福祉介護課'},
                                              {name: '健康づくり課', value: '健康づくり課'},
                                              {name: '税務課', value: '税務課'},
                                              {name: '建設課', value: '建設課'},
                                              {name: '農林水産課', value: '農林水産課'},
                                              {name: '上水道課', value: '上水道課'},
                                              {name: '議会事務局', value: '議会事務局'},
                                              {name: '下水道課', value: '下水道課'},
                                              {name: '学校教育課', value: '学校教育課'}]
                    return `
                    <tr class="editing-row">
                        <td>
                            <select
                                id="department-${reservation.reservationId}">
                                ${departmentOptions.map((option) => `<option value="${option.value}" ${reservation.department === option.value ? 'selected' : ''}>${option.name}</option>`).join('')}
                            </select>
                        </td>
                        <td>
                            <input
                                type="datetime-local"
                                id="start-${reservation.reservationId}"
                                value="${reservation.startDateTime}">
                        </td>
                        <td>
                            <input
                                type="datetime-local"
                                id="end-${reservation.reservationId}"
                                value="${reservation.endDateTime}">
                        </td>
                        <td class="memo-cell">
                            ✏️編集中<br>
                            ${getOverlapMemo(reservation,equipment.id)}
                        </td>
                        <td class="action-cell">
                            <div class="action-buttons">
                                <button class="save-btn" onclick="saveInlineReservation('${reservation.reservationId}')">保存</button>
                                <button class="cancel-btn" onclick="cancelInlineEdit()">中止</button>
                            </div>
                        </td>
                    </tr>
                    `;
                  }
/*inLine編集 step1 end*/
                  return `
                  <tr class="${rowClass} ${departmentChange}">
                    <td>
                      ${reservation.department}
                    </td>
                    <td>${formatDateTime(reservation.startDateTime)}
                    </td>
                    <td>${formatDateTime(reservation.endDateTime)}
                    </td>
                    <td class="memo-cell">
                      ${getOverlapMemo(reservation,equipment.id)}
                    </td>
                    <td class="action-cell">
                      <div class="action-buttons">
                        <button
                          type="button"
                          class="edit-btn"
                          onclick="editReservation('${reservation.reservationId}')"
                          ${isOtherEditing ? 'disabled' : ''}>
                          予約変更
                        </button>

                        <button
                          type="button"
                          class="delete-btn"
                          onclick="deleteReservation('${reservation.reservationId}')"
                          ${isOtherEditing ? 'disabled' : ''}>
                          予約取消
                        </button>
                      </div>
                    </td>
                  </tr>
                  `;
                })
              .join('')
            : `
            <tr>
              <td colspan="5" class="empty-message">
                この備品の予約はありません
              </td>
            </tr>
            `
          }
          </tbody>
        </table>
      </div>
    </article>
    `;
    }
  );

  // 備品名一覧表示
  if (equipmentList) {
    equipmentList.innerHTML = items.join('');
  }else {
    console.error('equipmentList要素が見つかりません。');
  }

}

/* 予約変更
* reservationId: 変更する予約のID
*/
function editReservation(reservationId) {

/*inLine編集 step1 start*/
  if (
      editingReservationId &&
      editingReservationId !== reservationId
  ) {
      return;
  }
/*inLine編集 step1 end*/

  const reservation = reservations.find(
      item => item.reservationId === reservationId
    );

  if (!reservation) {
    return;
  }
  editingReservationId = reservation.reservationId;
/*inLine編集 step1 start*/
/*
  equipmentIdSelect.value = reservation.equipmentId;
  departmentInput.value = reservation.department;
  startDateTimeInput.value = reservation.startDateTime;
  endDateTimeInput.value = reservation.endDateTime;
  addBtn.textContent = '✎ 予約を更新';

  window.scrollTo({top: 0,behavior: 'smooth'});
*/
  /*クリックされたら、編集対象の予約IDを保持して、予約一覧を再描画する*/
  renderList();

/*inLine編集 step1 end*/
}

/* 予約取消
* reservationId: 取消する予約のID
*/
function deleteReservation(reservationId) {

/*inLine編集 step1 start*/
  if (
      editingReservationId &&
      editingReservationId !== reservationId
  ) {
      return;
  }
/*inLine編集 step1 end*/

  const index = reservations.findIndex(
      reservation => reservation.reservationId === reservationId
    );

  if (index === -1) {
    return;
  }
  if (!confirm('この予約を取消しますか？')) {
    return;
  }
  reservations.splice(index, 1);
  saveReservations();
  renderList();
  editingReservationId = null;
  addBtn.textContent = '＋ 予約を追加';
}

/*inLine編集 step1 start*/
/* 編集中の予約をキャンセルする */
function cancelInlineEdit(){

    // 編集中の予約IDをリセット
    editingReservationId = null;

    // 予約一覧を再描画
    renderList();
}

/* 編集中の予約を保存する
* reservationId: 保存する予約のID
*/
function saveInlineReservation(reservationId) {

  // 編集中の予約を取得
  const reservation = reservations.find(item => item.reservationId === reservationId);

  if (reservation) {
    // 編集された予約の各情報を取得
    const department = document.getElementById(`department-${reservationId}`).value;
    const startDateTime = document.getElementById(`start-${reservationId}`).value;
    const endDateTime = document.getElementById(`end-${reservationId}`).value;

    const start = new Date(startDateTime);
    const end = new Date(endDateTime);

    if (
      Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())
    ) {
      alert('日時の形式が正しくありません。');
      return;
    }
    if (start >= end) {
      alert('利用終了日時は利用開始日時より後に設定してください。');
      return;
    }

    reservation.department = department;
    reservation.startDateTime = startDateTime;
    reservation.endDateTime = endDateTime;
  }else {
    console.error('予約が見つかりません。');
    return;
  }
  // 保存
  saveReservations();

  // 編集中の予約IDをリセット
  editingReservationId = null;

  // 予約一覧を再描画
  renderList();
}
/*inLine編集 step1 end*/

/* 予約追加
* 備品ID、利用部署、利用開始日時、利用終了日時を取得して予約を追加する
*/
function addReservation() {

  const equipmentId = equipmentIdSelect.value;
  const department = departmentInput.value.trim() || '未入力';
  const startDateTime = startDateTimeInput.value;
  const endDateTime = endDateTimeInput.value;

  if (!equipmentId) {
    alert('備品を選択してください。');
    return;
  }
  if (department === '未入力') {
    alert('利用部署を入力してください。');
    return;
  }
  if (!canReserve(equipmentId)) {
    alert('この備品は現在貸出できません。');
    return;
  }
  if (!startDateTime || !endDateTime) {
    alert('利用開始日時と利用終了日時を入力してください。');
    return;
  }

  const start = new Date(startDateTime);
  const end = new Date(endDateTime);

  if (
    Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())
  ) {
    alert('日時の形式が正しくありません。');
    return;
  }
  if (start >= end) {
    alert('利用終了日時は利用開始日時より後に設定してください。');
    return;
  }
  if (editingReservationId) {

    const reservation = reservations.find(
        item => item.reservationId === editingReservationId
      );

  if (reservation) {
      reservation.equipmentId = equipmentId;
      reservation.department = department;
      reservation.startDateTime = startDateTime;
      reservation.endDateTime = endDateTime;
    }
    editingReservationId = null;
    addBtn.textContent = '＋ 予約を追加';
  } else {
    reservations.push({
      reservationId: crypto.randomUUID(),
      equipmentId: equipmentId,
      department,
      startDateTime,
      endDateTime
    });
  }
  // 保存
  saveReservations();
  // 備品選択だけ初期化
  equipmentIdSelect.selectedIndex = 0;
  renderList();
}

/* 備品が予約可能かどうかを判定する
* equipmentId: 備品ID
* return: true 予約可能、false 予約不可
*/
function canReserve(equipmentId) {

    const equipment = getEquipments().find(item => item.id === equipmentId);

    return (
        equipment && equipment.status === 'available'
    );
}

/* 備品IDから備品名を取得する
* equipmentId: 備品ID
* return: 備品名、または削除済備品
*/
function getEquipmentName(equipmentId) {

    const equipments = getEquipments();
    const equipment = equipments.find(item => item.id === equipmentId);
 
    return equipment
        ? equipment.name
        : '削除済備品';
}

addBtn.addEventListener('click',addReservation);
printBtn.addEventListener('click',() => window.print());

setupEquipmentSelect();
loadReservations();
setDefaultDateTime();
renderList();

window.editReservation = editReservation;
window.deleteReservation = deleteReservation;
document.getElementById('currentMonth').textContent =
  new Intl.DateTimeFormat(
      'ja-JP',
      {
          year: 'numeric',
          month: 'long'
      }
  ).format(new Date())