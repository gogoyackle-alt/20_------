// 厳格モード宣言
'use strict';

// 予約データ構造
//  const reservationsList = [
//    {
//      reservationId: "...",
//      equipmentId: "EQ001",
//      departmentId: "DEP001",
//      startDateTime: "...",
//      endDateTime: "..."
//    }
//  ];

// 備品マスタ構造
//  const EQUIPMENT_MASTER = [
//    {
//      id: 'EQ001',
//      name: '備品名',
//      status: 'available' || 'repair' || 'unavailable'
//    }
//  ];

// 部署マスタ構造
//  const DEPARTMENT_MASTER = [
//    {
//      id: 'DEP001',
//      name: '部署名',
//      status: 'active' || 'inactive' || 'abolished'
//    }
//  ];

window.addEventListener(
  'storage',() => {
    setupEquipmentSelect();
    setupDepartmentSelect();
    renderList();
  }
);

// 予約データ(編集対象)
let editingReservationId = null;
// 下書きデータ addRealtimeEdit
let editingDraft = null;
// 下書きデータ addRealtimeEdit
let overlapInfos = null;
// 予約データを格納する配列
const reservationsList = [];
// 予約する備品
const equipmentIdSelect = document.getElementById('equipmentIdSelect');
// 利用部署
const departmentIdSelect = document.getElementById('departmentIdSelect');
// 利用開始日時
const startDateTimeInput = document.getElementById('startDateTimeInput');
// 利用終了日時
const endDateTimeInput = document.getElementById('endDateTimeInput');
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
// 部署マスタ
const DEPARTMENT_STORAGE_KEY = 'departmentMaster';

// 備品マスタをロード
function getEquipments() {
    return EQUIPMENT_MASTER;
}

// 部署マスタをロード
function getDepartments() {
    return DEPARTMENT_MASTER;
}

/* 備品選択肢をセットアップする */
function setupEquipmentSelect() {
  equipmentIdSelect.innerHTML = '<option value="">選択してください</option>';

  const equipments = getEquipments();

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

/* 部署選択肢をセットアップする */
function setupDepartmentSelect() {
  departmentIdSelect.innerHTML = '<option value="">選択してください</option>';

  const departments = getDepartments();

  departments.forEach(item => {

    const option = document.createElement('option');

    option.value = item.id;
    option.textContent = item.name;

    if (item.status !== 'active') {
      option.disabled = true;


      let statusLabel = '廃止';

      if (item.status === 'inactive') {
        statusLabel = '一時利用停止';
      }
      option.textContent =
        `${item.name}（${statusLabel}）`;
    }
    departmentIdSelect.appendChild(option);
  });
}

/* 予約データをローカルストレージから読み込む */
function loadReservations() {
  //画面表示予約リスト初期化
  reservationsList.length = 0;

  //localStorageから'equipmentReservations'を取得しsavedDataに格納
  const savedData = localStorage.getItem(
      'equipmentReservations'
    );

  if (!savedData) {
    return;
  }
  try {
    //savedDataをJSON形式からJavaオブジェクトにデコードし、parsedDataに設定
    const parsedData = JSON.parse(savedData);

    //予約リスト作成
    parsedData.forEach(item => {
      if (!item.reservationId) {
          item.reservationId = crypto.randomUUID();
      }
      reservationsList.push(item);
    });
  } catch (error) {
    console.error(
      '予約データの読み込みに失敗しました',
      error
    );
  }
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

/* 選択肢の色を変える */
function selectChangeColor(select) {

  if (select.value == 0){
      select.style.color = ''}
    else{
      select.style.color ='blue'
    }  
}

/* 日時をフォーマットする(YYYY/MM/DD HH:MM:SS) */
function formatDateTime(value) {
  if (!value) return '-';

  const date = new Date(value);

  return `${date.getFullYear()}
         /${String(date.getMonth() + 1).padStart(2, '0')}
         /${String(date.getDate()).padStart(2, '0')}
          ${String(date.getHours()).padStart(2, '0')}
         :${String(date.getMinutes()).padStart(2, '0')}`;
}

/* 予約の重複を判定する(基本判定) */
function hasOverlap(current, other) {

  const currentStart = new Date(current.startDateTime).getTime();
  const currentEnd = new Date(current.endDateTime).getTime();
  const otherStart = new Date(other.startDateTime).getTime();
  const otherEnd = new Date(other.endDateTime).getTime();

  //実際に利用期間が重複しているかどうか
  return currentStart < otherEnd && otherStart < currentEnd;
}

/*
 * 予約の重複情報(表示用情報)を生成する
 * reservation: 現在の予約オブジェクト
 * equipmentId: 備品ID
 * return: 重複情報の配列
 */
function getOverlapInfos(reservation, equipmentId) {

  return getOverlappingReservations(reservation, equipmentId)
    .map(item => {

      const overlapStart = new Date(
        Math.max(
          new Date(reservation.startDateTime),
          new Date(item.startDateTime)
        )
      );

      const overlapEnd = new Date(
        Math.min(
          new Date(reservation.endDateTime),
          new Date(item.endDateTime)
        )
      );

      return {
        departmentId: item.departmentId,
        overlapStart,
        overlapEnd
      };
    })
    .sort((a, b) =>
      a.overlapStart - b.overlapStart ||
      a.overlapEnd - b.overlapEnd ||
      a.departmentId.localeCompare(b.departmentId, 'ja')
    );
}
/*
function getOverlapInfos(reservation,equipmentId) {

  return getOverlappingReservations(reservation, equipmentId).map(item => {

    const overlapStart = new Date(
      Math.max(
        new Date(reservation.startDateTime),
        new Date(item.startDateTime))
    );

    const overlapEnd = new Date(
      Math.min(
        new Date(reservation.endDateTime),
        new Date(item.endDateTime)
      )
    );

    return {
      departmentId: item.departmentId,
      overlapStart,
      overlapEnd
    };
  });
}
*/
// 特定予約の重複相手取得
// 下書きデータ addRealtimeEdit
function getOverlappingReservations(reservation,equipmentId){
 
  const targetList = getComparisonReservations(reservation);
 
  return targetList.filter(item =>
    item.reservationId !== reservation.reservationId && item.equipmentId === equipmentId &&
    hasOverlap(reservation,item)
  );
}
/*
function getOverlappingReservations(reservation, equipmentId) {

  return reservationsList.filter(
    item =>
      item !== reservation &&
      item.equipmentId === equipmentId &&
      hasOverlap(reservation, item)
  );
}
*/
// 下書きデータ addRealtimeEdit
// 比較対象リスト作成
function getComparisonReservations(reservation){
 
  return reservationsList.map(item => {
  
    if(item.reservationId === reservation.reservationId){
      return reservation;
    }
  
  return item;
  });
}

/* 予約の重複情報を表示する
 * reservation: 現在の予約オブジェクト
 * equipmentId: 備品ID
 * return: 重複情報のHTML文字列
 */
// 下書きデータ addRealtimeEdit
function getOverlapMemo() {

  if (overlapInfos.length === 0) {
    return '✅ 利用予定';
  }

  let html = `<span class="warning-icon">⚠</span> 重複 ${overlapInfos.length}件<br>`;

  overlapInfos.forEach((item) => {
    html += `<br>
      ・⇔<span class="adjust-department">${getDepartmentName(item.departmentId)}</span>と重複している日時<br>
      ${formatDateTime(item.overlapStart)}～${formatDateTime(item.overlapEnd)}<br>
    `;
  });

  return html;
}
/*
function getOverlapMemo(reservation, equipmentId) {

  const overlapInfos =
    getOverlapInfos(reservation, equipmentId);

  if (overlapInfos.length === 0) {
    return '✅ 利用予定';
  }

  let html = `<span class="warning-icon">⚠</span> 重複 ${overlapInfos.length}件<br>`;

  overlapInfos.forEach((item) => {
    html += `<br>
      ・⇔<span class="adjust-department">${getDepartmentName(item.departmentId)}</span>と重複している日時<br>
      ${formatDateTime(item.overlapStart)}～${formatDateTime(item.overlapEnd)}<br>
    `;
  });

  return html;
}
*/

/* 予約データをローカルストレージに保存する */
function saveReservations(saveList) {
  localStorage.setItem(
    'equipmentReservations',
    JSON.stringify(saveList)
  );
}

/* 予約一覧を表示する */
function renderList() {
  reservationCount.textContent = String(reservationsList.length);

  const equipmentData = getEquipments();

  renderDuplicateSummary(equipmentData);

  // 予約リストにまだ何もない場合
  if (reservationsList.length === 0) {
    equipmentList.innerHTML = `
      <article class="equipment-card empty-card">
        <h3>予約はまだありません</h3>
        <p>上のフォームから備品を選んで、開始日時と終了日時を指定してください。</p>
      </article>
    `;
    return;
  }

  const items = equipmentData.map(
    (equipment) => {const itemReservations = reservationsList.filter(
      reservation => reservation.equipmentId === equipment.id)
      .sort((a, b) => {

        const startDiff = new Date(a.startDateTime) - new Date(b.startDateTime);

        if (startDiff !== 0) {
          return startDiff;
        }

        const endDiff = new Date(a.endDateTime) - new Date(b.endDateTime);
        
        if (endDiff !== 0) {
          return endDiff;
        }

        return a.departmentId.localeCompare(b.departmentId,'ja');
      })
      
      return renderEquipmentCard(equipment,itemReservations);
    }
  );

  // 備品名一覧表示
  if (equipmentList) {
    equipmentList.innerHTML = items.join('');
  }else {
    console.error('equipmentList要素が見つかりません。');
  }
}

/* 予約状況を表示 */
function renderDuplicateSummary(equipmentData) {

  const duplicateEquipments = equipmentData.filter(
    isDuplicateEquipment
  );

  duplicateItemCount.textContent = String(duplicateEquipments.length);

  if (duplicateEquipments.length === 0) {
    duplicateList.textContent = 'なし';
    return;
  }

  duplicateList.innerHTML =
    duplicateEquipments
      .map(renderDuplicateEquipment)
      .join('<br>');
}

/* 備品の予約が重複しているか判定 */
function isDuplicateEquipment(equipment) {

  const itemReservations =
    reservationsList.filter(
      reservation =>
        reservation.equipmentId === equipment.id
    );

  return itemReservations.some(reservation =>
    itemReservations.some(other =>
      reservation !== other &&
      hasOverlap(reservation, other)
    )
  );
}

/* 予約期間が重なっている利用部署の備品別一覧表示 */
function renderDuplicateEquipment(equipment) {

  const itemReservations =
    reservationsList.filter(
      reservation => reservation.equipmentId === equipment.id
    );

  const overlaps =
    getOverlapPairs(itemReservations)
      .map(pair => {

        const departmentIds = [
          pair.reservation.departmentId,
          pair.other.departmentId
        ].sort((a, b) => a.localeCompare(b, 'ja'));

        return departmentIds
          .map(getDepartmentName)
          .join('⇔');
      });

  return `
    ● ${getEquipmentName(equipment.id)}<br>
    （${[...new Set(overlaps)]
      .join('）<br>（')}）
  `;
}

/* 備品全体の重複ペア取得 */
function getOverlapPairs(itemReservations) {

  const pairs = [];

  itemReservations.forEach(
    (reservation, index) => {

      itemReservations
        .slice(index + 1)
        .forEach(other => {

          if (hasOverlap(reservation, other)) {
            pairs.push({
              reservation,
              other,
              overlapStart:
                new Date(
                  Math.max(
                    new Date(reservation.startDateTime),
                    new Date(other.startDateTime)
                  )
                ),
              overlapEnd:
                new Date(
                  Math.min(
                    new Date(reservation.endDateTime),
                    new Date(other.endDateTime)
                  )
                )
            });
          }
        });
    }
  );

  return pairs;
}

/* 予約一覧の組立 */
function renderEquipmentCard(equipment,itemReservations) {

  let previousDepartmentId = null;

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

                  const classDepartmentChange =
                    previousDepartmentId && previousDepartmentId !== reservation.departmentId
                      ? 'department-change' : '';

                  previousDepartmentId = reservation.departmentId;

                  // 下書きデータ addRealtimeEdit
                  let classPriority = '';
                  const priority = getReservationPriority(reservation, equipment.id);

                  classPriority = priority === 'earlier' ? 'priority-earlier' : 'priority-later';

                  if (reservation.reservationId === editingReservationId) {
                    overlapInfos = getOverlapInfos(editingDraft, equipment.id);
                    if (overlapInfos.length === 0) {
                      classPriority = 'priority-none';
                    }
                  }else{
                    overlapInfos = getOverlapInfos(reservation, equipment.id);
                    if (overlapInfos.length === 0) {
                      classPriority = 'priority-none';
                    }
                  }
                  /*
                  const priority = getReservationPriority(reservation, equipment.id);
                  const classPriority = priority === 'earlier' ? 'priority-earlier' : 'priority-later';
                  */

                  const isOtherReservation =
                      editingReservationId !== null &&
                      editingReservationId !== reservation.reservationId;

                // 下書きデータ addRealtimeEdit
                if (reservation.reservationId === editingReservationId) {
                  return renderEditingRow(editingDraft,equipment);
                }
                /*
                if (editingReservationId === reservation.reservationId) {
                  return renderEditingRow(reservation,equipment);
                }
                */
                return renderReservationRow(reservation,
                                            equipment,
                                            classPriority,
                                            classDepartmentChange,
                                            isOtherReservation);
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

/*
 * 予約の優先順位を判定する
 * reservation: 現在の予約オブジェクト
 * equipmentId: 備品ID
 * return: 'earlier' または 'later'
 */
function getReservationPriority(reservation, equipmentId) {

  const sameEquipmentReservations = reservationsList.filter(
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
      new Date(item.startDateTime).getTime() === new Date(reservation.startDateTime).getTime()
    );
  });

  if (sameStart.length > 0 && sameStart[0] !== reservation) {
    return 'later';
  }

  return 'earlier';
}

/*
 * 編集行を生成する
 * reservation: 現在の予約オブジェクト
 * equipmentId: 備品ID
 * return: html文字列
 */
// 下書きデータ addRealtimeEdit
function renderEditingRow(reservation,equipment) {
  return `
  <tr class="editing-row">
    <td>
      <input 
        type="hidden"
        id="department-${reservation.reservationId}"
        value="${reservation.departmentId}"
        disabled>
        ${getDepartmentName(reservation.departmentId)}
      <!-- start 利用部署の付け替えを行う場合に備えて残しておく
      <select
        id="department-${reservation.reservationId}">
        ${getDepartments().map((option) => `<option value="${option.id}" ${reservation.departmentId === option.id ? 'selected' : ''}>${option.name}</option>`).join('')}
      </select>
       end 利用部署の付け替えを行う場合に備えて残しておく-->
    </td>
    <td>
      <input
        type="datetime-local"
        id="start-${reservation.reservationId}"
        value="${editingDraft.startDateTime}"
        oninput="updateEditingField('startDateTime',this.value)">
    </td>
    <td>
      <input
        type="datetime-local"
        id="end-${reservation.reservationId}"
        value="${editingDraft.endDateTime}"
        oninput="updateEditingField('endDateTime',this.value)">
    </td>
    <td class="memo-cell">
        ✏️<span class="editing-indicator">編集中</span>
        ${getOverlapMemo()}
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
function updateEditingField(field,value){
 
  editingDraft[field] = value;
  
  renderList();
}

/*
function renderEditingRow(reservation,equipment) {
  return `
  <tr class="editing-row">
      <td>
          <select
              id="department-${reservation.reservationId}">
              ${getDepartments().map((option) => `<option value="${option.id}" ${reservation.departmentId === option.id ? 'selected' : ''}>${option.name}</option>`).join('')}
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
          ✏️<span class="editing-indicator">編集中</span>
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
*/

/*
 * 予約行を生成する
 * reservation: 現在の予約オブジェクト
 * equipment: 備品
 * classDepartmentChange:
 * classPriority:
 * isOtherReservation:
 * return: html文字列
 */
function renderReservationRow(reservation,equipment,classPriority,classDepartmentChange,isOtherReservation) {
  return `
  <tr class="${classPriority} ${classDepartmentChange}">
    <td>
      ${getDepartmentName(reservation.departmentId)}
    </td>
    <td>${formatDateTime(reservation.startDateTime)}
    </td>
    <td>${formatDateTime(reservation.endDateTime)}
    </td>
    <td class="memo-cell">
      <!-- 下書きデータ chg RealtimeEdit ${getOverlapMemo(reservation,equipment.id)} -->
      ${getOverlapMemo()}
    </td>
    <td class="action-cell">
      <div class="action-buttons">
        <button
          type="button"
          class="edit-btn"
          onclick="editReservation('${reservation.reservationId}')"
          ${isOtherReservation ? 'disabled' : ''}>
          予約変更
        </button>
        <button
          type="button"
          class="delete-btn"
          onclick="deleteReservation('${reservation.reservationId}')"
          ${isOtherReservation ? 'disabled' : ''}>
          予約取消
        </button>
      </div>
    </td>
  </tr>
  `;
}

/*
 * 予約変更
 * reservationId: 変更する予約のID
 */
function editReservation(reservationId) {
  // 下書きデータ addRealtimeEdit
  editingReservationId = null;
  editingDraft = null;
  /*
  if (
      editingReservationId &&
      editingReservationId !== reservationId
  ) {
      return;
  }
  */

  const reservation = reservationsList.find(
      item => item.reservationId === reservationId
    );

  if (!reservation) {
    return;
  }

  // 下書きデータ addRealtimeEdit
  editingDraft = {
    ...reservation
  };

  /*クリックされたら、編集対象の予約IDを保持して、予約一覧を再描画する*/
  editingReservationId = reservationId;
  renderList();
}

/*
 * 予約取消
 * reservationId: 取消する予約のID
 */
function deleteReservation(reservationId) {
  if (editingReservationId && editingReservationId !== reservationId) {
    return;
  }

  const index = reservationsList.findIndex(
      reservation => reservation.reservationId === reservationId
    );

  if (index === -1) {
    return;
  }
  if (!confirm('この予約を取消しますか？')) {
    return;
  }
  reservationsList.splice(index, 1);
  saveReservations(reservationsList);
  renderList();
  editingReservationId = null;
  addBtn.textContent = '＋ 予約を追加';
}

/* 編集中の予約をキャンセルする */
function cancelInlineEdit(){
    // 編集中の予約IDをリセット
    editingReservationId = null;
    editingDraft = null;
    // 予約一覧を再描画
    renderList();
}

/*
 * 編集中の予約を保存する
 * reservationId: 保存する予約のID
 */
function saveInlineReservation(reservationId) {
  // 編集中の予約を取得
  const reservation = reservationsList.find(item => item.reservationId === reservationId);

  if (reservation) {
    // 編集された予約の各情報を取得
    const departmentId = document.getElementById(`department-${reservationId}`).value;
    const startDateTime = document.getElementById(`start-${reservationId}`).value;
    const endDateTime = document.getElementById(`end-${reservationId}`).value;
    const start = new Date(startDateTime);
    const end = new Date(endDateTime);

    if (!departmentId) {
      alert('利用部署を選択してください。');
      return;
    }
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      alert('日時の形式が正しくありません。');
      return;
    }
    if (start >= end) {
      alert('利用終了日時は利用開始日時より後に設定してください。');
      return;
    }
    reservation.departmentId = departmentId;
    reservation.startDateTime = startDateTime;
    reservation.endDateTime = endDateTime;
  }else {
    console.error('予約が見つかりません。');
    return;
  }
  // 保存
  saveReservations(reservationsList);
  // 編集中の予約IDをリセット
  editingReservationId = null;
  editingDraft = null;
  // 予約一覧を再描画
  renderList();
}

/*
 * 予約追加
 * 備品ID、利用部署ID、利用開始日時、利用終了日時を取得して予約を追加する
 */
function addReservation() {

  const equipmentId = equipmentIdSelect.value;
  const departmentId = departmentIdSelect.value;
  const startDateTime = startDateTimeInput.value;
  const endDateTime = endDateTimeInput.value;

  if (!equipmentId) {
    alert('備品を選択してください。');
    return;
  }
  if (!departmentId) {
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

  // reservationsList(予約リスト)に新規予約ID採番して追加
  reservationsList.push({
    reservationId: crypto.randomUUID(),
    equipmentId: equipmentId,
    departmentId: departmentId,
    startDateTime: startDateTime,
    endDateTime: endDateTime
  });

  // 保存
  saveReservations(reservationsList);
  // 備品選択だけ初期化
  equipmentIdSelect.selectedIndex = 0;
  equipmentIdSelect.style.color =''
  // 画面再描画
  renderList();
}

/*
 * 備品が予約可能かどうかを判定する
 * equipmentId: 備品ID
 * return: true 予約可能、false 予約不可
 */
function canReserve(equipmentId) {

    const equipment = getEquipments().find(item => item.id === equipmentId);

    return (
        equipment && equipment.status === 'available'
    );
}

/*
 * 備品IDから備品名を取得する
 * equipmentId: 備品ID
 * return: 備品名、または削除済備品
 */
function getEquipmentName(equipmentId) {

  const equipments = getEquipments();
  const equipment = equipments.find(item => item.id === equipmentId);

  return equipment? equipment.name : '削除済備品';
}

/*
 * 部署IDから部署名を取得する
 * departmentId: 部署ID
 * return: 部署名、または不明部署
 */
function getDepartmentName(departmentId) {

  const departments = getDepartments();
  const department = departments.find(item => item.id === departmentId);

  return department? department.name : '不明部署';
}

addBtn.addEventListener('click',addReservation);
printBtn.addEventListener('click',() => window.print());

setupEquipmentSelect();
setupDepartmentSelect();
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