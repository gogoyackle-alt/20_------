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

/**予約データ(編集対象)
 * @type {string|''}
 */
let editingReservationId = '';

/**下書きデータ
 * @type {reservationData|null}
 */
let editingDraft = null;

/**予約件数 */
const reservationCount = /** @type {HTMLSpanElement} */ (document.getElementById('reservationCount'));

/**予約一覧表示要素 */
const reserveEquipmentList = /** @type {HTMLDivElement} */ (document.getElementById('equipmentList'));

/**重複備品数 */
const duplicateItemCount = /** @type {HTMLSpanElement} */ (document.getElementById('duplicateItemCount'));

/**予約状況表示要素 */
const duplicateList = /** @type {HTMLDivElement} */ (document.getElementById('duplicateList'));

(() => {
  // 厳格モード宣言
  'use strict';

  /** 予約一覧画面のローカルストレージ変更を監視する */
  window.addEventListener('storage', () => {
    setupEquipmentSelect();
    setupDepartmentSelect();
    renderList();
  });

  // 備品貸出一覧画面専用の変数

  /** 予約する備品 */
  const equipmentIdSelect = /** @type {HTMLSelectElement} */ (document.getElementById('equipmentIdSelect'));

  /** 利用部署 */
  const departmentIdSelect = /** @type {HTMLSelectElement} */ (document.getElementById('departmentIdSelect'));

  /** 利用開始日時 */
  const startDateTimeInput = /** @type {HTMLInputElement} */ (document.getElementById('startDateTimeInput'));

  /** 利用終了日時 */
  const endDateTimeInput = /** @type {HTMLInputElement} */ (document.getElementById('endDateTimeInput'));

  /** 予約追加ボタン */
  const addBtn = /** @type {HTMLButtonElement} */ (document.getElementById('addBtn'));

  /** 管理表印刷ボタン */
  const printBtn = /** @type {HTMLButtonElement} */ (document.getElementById('printBtn'));

  /**
   * 備品選択肢をセットアップする
   */
  function setupEquipmentSelect() {
    equipmentIdSelect.innerHTML =
      '<option value="">選択してください</option>';

    // 備品ID順に並べ替える（元の配列は変更しない）
    const equipments = [...getEquipments()].sort(
      (a, b) => a.id.localeCompare(b.id)
    );

    equipments.forEach(item => {
      const option = document.createElement('option');

      option.value = item.id;
      option.textContent = item.name;

      if (item.status !== 'available') {
        option.disabled = true;

        let statusLabel = '利用不可';

        if (item.status === 'repair') {
          statusLabel = '修理中';
        }

        option.textContent =
          `${item.name}（${statusLabel}）`;
      }

      equipmentIdSelect.appendChild(option);
    });
  }

  /**
   * 部署選択肢をセットアップする
   */
  function setupDepartmentSelect() {
    departmentIdSelect.innerHTML =
      '<option value="">選択してください</option>';

    const departments = [...getDepartments()]
      .sort((a, b) => a.id.localeCompare(b.id));

    departments.forEach((item) => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.name;

      if (item.status !== 'active') {
        option.disabled = true;

        let statusLabel = '廃止';
        if (item.status === 'inactive') {
          statusLabel = '休止';
        }

        option.textContent = `${item.name}（${statusLabel}）`;
      }

      departmentIdSelect.appendChild(option);
    });
  }

  /**
   * 初期入力内容設定
   */
  function setDefaultData() {
    const start = new Date();
    const end = new Date(start);

    end.setHours(end.getHours() + 1);
    startDateTimeInput.value = formatDateTime10Min(start);
    endDateTimeInput.value = formatDateTime10Min(end);

    equipmentIdSelect.dataset.original = '';
    departmentIdSelect.dataset.original = '';
    startDateTimeInput.dataset.original = '';
    endDateTimeInput.dataset.original = '';
  }

  /**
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
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');

    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  /**
   * 部署IDから部署名を取得する
   * @param {string} departmentId: 部署ID
   * @returns {string} 部署名、または不明部署
   */
  function getDepartmentName(departmentId) {
    const departments = getDepartments();
    const department = departments.find((item) => item.id === departmentId);

    return department ? department.name : '不明部署';
  }

  /**
   * 予約追加
   * 備品ID、利用部署ID、利用開始日時、利用終了日時を取得して予約を追加する
   */
  function addReservation() {
    if (!equipmentIdSelect.value) {
      alert('備品を選択してください。');
      return;
    }
    if (!canReserve(equipmentIdSelect.value)) {
      alert('この備品は現在貸出できません。');
      return;
    }
    // バリデーションチェック
    if (validateReservation(departmentIdSelect.value,
                            startDateTimeInput.value,
                            endDateTimeInput.value) === false) {
      return;
    }
    // 予約リスト追加
    createReservation();
    // 保存
    saveReservations(reservationsList);

    // 予約登録の入力値を保存
    equipmentIdSelect.dataset.original = equipmentIdSelect.value;
    departmentIdSelect.dataset.original = departmentIdSelect.value;
    startDateTimeInput.dataset.original = startDateTimeInput.value;
    endDateTimeInput.dataset.original = endDateTimeInput.value;

    // 予約登録の入力欄を青に戻す
    equipmentIdSelect.style.color = 'blue';
    departmentIdSelect.style.color = 'blue';
    startDateTimeInput.style.color = 'blue';
    endDateTimeInput.style.color = 'blue';

    // 予約一覧を再描画
    renderList();
  }

  /**
   * 備品が予約可能かどうかを判定する
   * @param {string} equipmentId: 備品ID
   * @returns {boolean} true 予約可能、false 予約不可
   */
  function canReserve(equipmentId) {
      return getEquipments().some(
          item => item.id === equipmentId &&
                  item.status === 'available'
      );
  }

  /**
   * reservationsList(予約リスト)に新規予約ID採番して追加
   * @returns {void}
   */
  function createReservation() {
    reservationsList.push({
      reservationId: crypto.randomUUID(),
      equipmentId: equipmentIdSelect.value,
      departmentId: departmentIdSelect.value,
      startDateTime: startDateTimeInput.value,
      endDateTime: endDateTimeInput.value
    });
  }

  /**
   * 選択肢の色を変える
   * @param {Event} event イベントオブジェクト
   */
  function controlChangeColor(event) {
    /** @type {HTMLInputElement | HTMLSelectElement} */
    const control = /** @type {HTMLInputElement | HTMLSelectElement} */ (event.currentTarget);

    if (control.value === '') {
      control.style.color = 'orangered';
      return;
    }

    control.style.color =
      control.dataset.original === '' ||
      control.value === control.dataset.original
        ? 'blue'
        : 'orangered';
  }

  /**
   * 管理表印刷ボタン押下時の処理
   */
  function printReservationSheet() {
    window.open('./print/備品貸出一覧印刷.html', '_blank');
  }

  addBtn.addEventListener('click', addReservation);
  printBtn.addEventListener('click', printReservationSheet);

  equipmentIdSelect.addEventListener('change', controlChangeColor);
  departmentIdSelect.addEventListener('change', controlChangeColor);
  startDateTimeInput.addEventListener('input', controlChangeColor);
  endDateTimeInput.addEventListener('input', controlChangeColor);

  setupEquipmentSelect();
  setupDepartmentSelect();
  loadReservations();
  setDefaultData();
  renderList();

  window.editReservation = editReservation;
  window.deleteReservation = deleteReservation;
  window.saveInlineReservation = saveInlineReservation;
  window.cancelInlineEdit = cancelInlineEdit;
  window.updateEditingField = updateEditingField;

  /** @type {HTMLSpanElement} */
  (document.getElementById('currentDate')).textContent = formatFullDate(new Date());
  /** @type {HTMLSpanElement} */
  (document.getElementById('superviseDepartment')).textContent = getDepartmentName('DEP001');
  /** @type {HTMLSpanElement} */
  (document.getElementById('footerSuperviseDepartment')).textContent = getDepartmentName('DEP001');

})();

/**
 * 予約一覧を表示する
 */
function renderList() {
  reservationCount.textContent = String(reservationsList.length);

  const equipmentData = getEquipments();

  renderDuplicateSummary(equipmentData);

  // 予約リストにまだ何もない場合
  if (reservationsList.length === 0) {
    reserveEquipmentList.innerHTML =
     `
      <article class="equipment-card empty-card">
        <h3>予約はまだありません</h3>
        <p>上のフォームから備品を選んで、開始日時と終了日時を指定してください。</p>
      </article>
    `;
    return;
  }

  const html = equipmentData
    .map((equipment) => {

      const itemReservations = reservationsList
          .filter((reservation) => reservation.equipmentId === equipment.id)
          .sort(compareReservations);

      return renderEquipmentCard(equipment, itemReservations);
    })
    .join('');

  // 備品名一覧表示
  if (reserveEquipmentList) {
    reserveEquipmentList.innerHTML = html;
  } else {
    console.error('reserveEquipmentList要素が見つかりません。');
  }
}

/**
 * 予約変更
 * @param {string} reservationId: 変更する予約ID
 */
function editReservation(reservationId) {
  editingReservationId = '';
  editingDraft = null;

  const reservation =
    reservationsList.find((item) => item.reservationId === reservationId);

  if (!reservation) {
    return;
  }

  // 下書きデータ→予約リスト
  editingDraft = {
    ...reservation
  };

  // クリックされたら、編集対象の予約IDを保持して、予約一覧を再描画する
  editingReservationId = reservationId;
  renderList();
}

/**
 * 編集中の予約を保存する
 * @param {string} reservationId 保存する予約のID
 */
function saveInlineReservation(reservationId) {
  // 編集中の予約を取得
  const reservation = reservationsList.find(
    (item) => item.reservationId === reservationId
  );

  // 予約が見つからなければ終了
  if (!reservation) {
    console.error('予約が見つかりません。');
    return;
  }

  // 編集された予約の各情報を取得
  const departmentId =
    /** @type {HTMLSelectElement} */
    (document.getElementById(`department-${reservationId}`)).value;

  const startDateTime =
    /** @type {HTMLInputElement} */
    (document.getElementById(`start-${reservationId}`)).value;

  const endDateTime =
    /** @type {HTMLInputElement} */
    (document.getElementById(`end-${reservationId}`)).value;

  // バリデーションチェック
  if (!validateReservation(departmentId, startDateTime, endDateTime)) {
      return;
  }

  // 編集中の予約を予約リストに反映
  reservation.departmentId = departmentId;
  reservation.startDateTime = startDateTime;
  reservation.endDateTime = endDateTime;

  // 保存
  saveReservations(reservationsList);

  // 編集中の予約IDをリセット
  editingReservationId = '';
  editingDraft = null;

  // 予約一覧を再描画
  renderList();
}

/**
 * 編集中の予約をキャンセルする
 */
function cancelInlineEdit() {
  // 編集中の予約IDをリセット
  editingReservationId = '';
  editingDraft = null;
  // 予約一覧を再描画
  renderList();
}

/**
 * @typedef {Object} ReservationDraft
 * @property {string} departmentId
 * @property {string} startDateTime
 * @property {string} endDateTime
 */

/** @typedef {keyof ReservationDraft} ReservationDraftField */

/**
 * 入力変更シミュレーション
 * @param {ReservationDraftField} field 変更されたフィールド名
 * @param {string} value 変更された値
 */
function updateEditingField(field, value) {
  /** @type {ReservationDraft} */
  const draft = /** @type {ReservationDraft} */ (editingDraft);

  draft[field] = value;

  renderList();
}

/**
 * 予約取消
 * @param {string} reservationId: 取消す予約ID
 */
function deleteReservation(reservationId) {
  if (editingReservationId && editingReservationId !== reservationId) {
    return;
  }

  const index = reservationsList.findIndex((reservation) => reservation.reservationId === reservationId);

  if (index === -1) {
    return;
  }
  if (!confirm('この予約を取消しますか？')) {
    return;
  }
  reservationsList.splice(index, 1);
  saveReservations(reservationsList);
  renderList();
  editingReservationId = '';
  /** 予約追加ボタン */
  const addBtn = /** @type {HTMLButtonElement} */ (document.getElementById('addBtn'));
  addBtn.textContent = '＋ 予約を追加';
}

/**
 * バリデーションチェック
 * @param {string} departmentId: 利用部署ID
 * @param {string} startDateTime: 利用開始日時
 * @param {string} endDateTime: 利用終了日時
 * @returns {boolean} バリデーション結果
 */
function validateReservation(departmentId, startDateTime, endDateTime) {
  if (!departmentId) {
    alert('利用部署を選択してください。');
    return false;
  }
  if (!startDateTime || !endDateTime) {
    alert('利用開始日時と利用終了日時を入力してください。');
    return false;
  }

  const start = new Date(startDateTime);
  const end = new Date(endDateTime);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    alert('日時の形式が正しくありません。');
    return false;
  }
  if (start >= end) {
    alert('利用終了日時は利用開始日時より後に設定してください。');
    return false;
  }
  return true;
}

/**
 * 予約状況を表示
 *
 * @param {Array<equipmentData>} equipmentData 備品データ
 */
function renderDuplicateSummary(equipmentData) {
  const duplicateEquipments =
    equipmentData.filter(isDuplicateEquipment);

  // 重複している備品の数
  duplicateItemCount.textContent =
    String(duplicateEquipments.length);

  if (duplicateEquipments.length === 0) {
    duplicateList.textContent = 'なし';
    return;
  }

  /**
   * 3列それぞれの表示データ
   * @type {Array<Array<{
   *   equipment: equipmentData,
   *   overlaps: string[]
   * }>>}
   */
  const columns = [[], [], []];

  // 各列に割り当てた重複情報の件数
  const columnCounts = [0, 0, 0];

  // 備品ごとに重複情報を取得
  for (const equipment of duplicateEquipments) {

    const itemReservations = reservationsList.filter(
      reservation => reservation.equipmentId === equipment.id
    );

    const overlaps = getOverlapPairs(itemReservations)
      .map(pair => {

        const departmentIds = [
          pair.reservation.departmentId,
          pair.other.departmentId
        ].sort((a, b) => a.localeCompare(b, 'ja'));

        return departmentIds.map(getDepartmentName).join('⇔');
      });

    // 同じ部署の組み合わせは1件にまとめる
    const uniqueOverlaps = [...new Set(overlaps)];

    // 重複情報を最も件数の少ない列に割り当てる
    for (const overlap of uniqueOverlaps) {

      const columnIndex = columnCounts.indexOf(
        Math.min(...columnCounts)
      );

      // 同じ備品が同じ列に既にあれば、そのカードに追加
      let group = columns[columnIndex].find(
        item => item.equipment.id === equipment.id
      );

      // なければ新しいカードを作成
      if (!group) {
        group = {
          equipment,
          overlaps: []
        };

        columns[columnIndex].push(group);
      }

      group.overlaps.push(overlap);

      // 列の表示件数を加算
      columnCounts[columnIndex]++;
    }
  }

  // 3列のHTMLを作成
  duplicateList.innerHTML = columns.map(column => `
    <div class="duplicate-column">
      ${column.map(item =>
        renderDuplicateEquipment(
          item.equipment,
          item.overlaps
        )
      ).join('')}
    </div>
  `).join('');
}

/**
 * 備品の予約が重複しているか判定
 * @param {equipmentData} equipment 備品データ
 * @returns {boolean} 重複している場合はtrue、そうでない場合はfalse
 */
function isDuplicateEquipment(equipment) {
  const itemReservations = reservationsList.filter((reservation) => reservation.equipmentId === equipment.id);

  return itemReservations.some((reservation) =>
    itemReservations.some((other) => reservation !== other && hasOverlap(reservation, other))
  );
}

/**
 * 重複備品の一覧表示
 *
 * @param {equipmentData} equipment 備品データ
 * @param {Array<string>} overlaps 重複する部署の組み合わせ
 * @returns {string} HTML
 */
function renderDuplicateEquipment(equipment, overlaps) {
  return `
    <div class="duplicate-item">
      <strong>${getEquipmentName(equipment.id)}</strong><br>
      ${overlaps.map(item => `・${item}`).join('<br>')}
    </div>
  `;
}

/**
 * 予約の重複を判定する(基本判定)
 * @param {reservationData} current 現在の予約
 * @param {reservationData} other 他の予約
 * @returns {boolean} 重複している場合はtrue、そうでない場合はfalse
 */
function hasOverlap(current, other) {
  const currentStart = new Date(current.startDateTime).getTime();
  const currentEnd = new Date(current.endDateTime).getTime();
  const otherStart = new Date(other.startDateTime).getTime();
  const otherEnd = new Date(other.endDateTime).getTime();

  //実際に利用期間が重複しているかどうか
  return currentStart < otherEnd && otherStart < currentEnd;
}

/**
 * 備品全体の重複ペア取得
 * @param {Array<reservationData>} itemReservations 備品の予約一覧
 * @returns {Array<{reservation: reservationData, other: reservationData, overlapStart: Date, overlapEnd: Date}>} 重複ペアの配列
 */
function getOverlapPairs(itemReservations) {
  /**
   * @type {Array<{reservation: reservationData,
   *               other: reservationData,
   *               overlapStart: Date,
   *               overlapEnd: Date}>}
   */
  const pairs = [];

  itemReservations.forEach((reservation, index) => {
    itemReservations.slice(index + 1).forEach((other) => {
      if (hasOverlap(reservation, other)) {
        pairs.push({
          reservation,
          other,
          overlapStart: new Date(
            Math.max(Number(new Date(reservation.startDateTime)),
                     Number(new Date(other.startDateTime)))
          ),
          overlapEnd: new Date(Math.min(Number(new Date(reservation.endDateTime)),
                                        Number(new Date(other.endDateTime))))
        });
      }
    });
  });

  return pairs;
}

/**
 * 備品IDから備品名を取得する
 * @param {string} equipmentId: 備品ID
 * @returns {string} 備品名|'削除済備品'
 */
function getEquipmentName(equipmentId) {

  const equipments = getEquipments();
  const equipment = equipments.find((item) => item.id === equipmentId);

  return equipment ? equipment.name : '削除済備品';
}

/**
 * 予約一覧の組立
 * @param {equipmentData} equipment 備品データ
 * @param {Array<reservationData>} itemReservations 予約一覧
 * @returns {string} HTML文字列
 */
function renderEquipmentCard(equipment, itemReservations) {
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
          ${buildEquipmentViewModel(equipment, itemReservations)}
          </tbody>
        </table>
      </div>
    </article>
  `;
}

/**
 * 予約一覧データの組立
 * @param {equipmentData} equipment 備品データ
 * @param {Array<reservationData>} itemReservations 予約一覧
 * @returns {string} HTML文字列
 */
function buildEquipmentViewModel(equipment, itemReservations) {

  // 編集中の予約があれば、編集内容を反映した一覧で判定する
  const priorityReservations = itemReservations.map(reservation =>
      reservation.reservationId === editingReservationId && editingDraft
          ? editingDraft
          : reservation
  );

  const priorityMap = getReservationPriorityMap(priorityReservations);

  // HTML文字列を格納する変数を初期化
  let htmlString = '';
  /**
   * 前回の利用部署ID
   * @type {string|''}
   */
  let previousDepartmentId = '';

  if (itemReservations.length > 0) {
    itemReservations.forEach((reservation) => {
      if (reservation.reservationId === editingReservationId && editingDraft) {
          const overlapInfos = getOverlapInfos(editingDraft, equipment.id);
          htmlString += renderEditingRow(editingDraft, overlapInfos);
      } else {
        // class名：'priority-earlier' : 'priority-later' : 'priority-none'
        const overlapInfos = getOverlapInfos(reservation, equipment.id);
        const classPriority =
            priorityMap.get(reservation.reservationId) ?? 'priority-none';
        const classDepartmentChange =
          previousDepartmentId && previousDepartmentId !== reservation.departmentId
            ? 'department-change'
            : '';

        previousDepartmentId = reservation.departmentId;

        const isOtherReservation =
         editingReservationId !== '' && editingReservationId !== reservation.reservationId;

        htmlString += renderReservationRow(
          reservation,
          classPriority,
          classDepartmentChange,
          isOtherReservation,
          overlapInfos
        );
      }
    });
  } else {
    htmlString += `
    <tr>
      <td colspan="5" class="empty-message">
        この備品の予約はありません
      </td>
    </tr>
    `;
  }
  return htmlString;
}

/**
 * 予約の重複情報(表示用情報)を生成する
 * @param {reservationData} reservation: 現在の予約オブジェクト
 * @param {string} equipmentId: 備品ID
 * @returns {Array<overlapInfo>} 重複情報の配列
 */
function getOverlapInfos(reservation, equipmentId) {
  return getOverlappingReservations(reservation, equipmentId)
    .map((item) => {

      const overlapStart = new Date(
        Math.max(Number(new Date(reservation.startDateTime)),
                 Number(new Date(item.startDateTime)))
      );

      const overlapEnd = new Date(
        Math.min(Number(new Date(reservation.endDateTime)),
                 Number(new Date(item.endDateTime)))
      );

      return {
          reservationId: item.reservationId,
          equipmentId: item.equipmentId,
          departmentId: item.departmentId,
          overlapStart,
          overlapEnd
      };
    })
    .sort(
      (a, b) =>
        Number(a.overlapStart) - Number(b.overlapStart) ||
        Number(a.overlapEnd) - Number(b.overlapEnd) ||
        a.departmentId.localeCompare(b.departmentId, 'ja')
    );
}

/**
 * 編集行を生成する
 * @param {reservationData} editingDraft: 現在の予約オブジェクトの下書きデータ
 * @param {Array<overlapInfo>} overlapInfos: 重複情報の配列
 * @returns {string} HTML文字列
 */
function renderEditingRow(editingDraft, overlapInfos) {
  return `
  <tr class="editing-row">
    <td>
      <input
        type="hidden"
        id="department-${editingDraft.reservationId}"
        value="${editingDraft.departmentId}"
        disabled>
        ${getDepartmentName(editingDraft.departmentId)}
      <!-- start 利用部署の付け替えを行う場合に備えて残しておく
      <select
        id="department-${editingDraft.reservationId}">
        ${getDepartments()
          .map(
            (option) =>
              `<option value="${option.id}" ${editingDraft.departmentId === option.id ? 'selected' : ''}>${option.name}</option>`
          )
          .join('')}
      </select>
        end 利用部署の付け替えを行う場合に備えて残しておく-->
    </td>
    <td>
      <input
        type="datetime-local"
        id="start-${editingDraft.reservationId}"
        value="${editingDraft.startDateTime}"
        oninput="updateEditingField('startDateTime',this.value)">
    </td>
    <td>
      <input
        type="datetime-local"
        id="end-${editingDraft.reservationId}"
        value="${editingDraft.endDateTime}"
        oninput="updateEditingField('endDateTime',this.value)">
    </td>
    <td class="memo-cell">
        ✏️<span class="editing-indicator">編集中</span>
        ${getOverlapMemo(overlapInfos)}
    </td>
    <td class="action-cell">
      <div class="action-buttons">
        <button class="save-btn" onclick="saveInlineReservation('${editingDraft.reservationId}')">保存</button>
        <button class="cancel-btn" onclick="cancelInlineEdit()">中止</button>
      </div>
    </td>
  </tr>
  `;
}

/**
 * 予約の重複情報（表示用情報）
 * @typedef {Object} overlapInfo
 * @property {string} reservationId 予約ID
 * @property {string} equipmentId 備品ID
 * @property {string} departmentId 部署ID
 * @property {Date} overlapStart 重複開始日時
 * @property {Date} overlapEnd 重複終了日時
 */

/**
 * 特定予約の重複相手取得
 * @param {reservationData} reservation: 現在の予約オブジェクト
 * @param {string} equipmentId: 備品ID
 * @returns {Array<reservationData>} 重複する予約の配列
 */
function getOverlappingReservations(reservation, equipmentId) {
  const targetList = getComparisonReservations(reservation);

  return targetList.filter(
    (item) =>
      item.reservationId !== reservation.reservationId &&
      item.equipmentId === equipmentId &&
      hasOverlap(reservation, item)
  );
}

/**
 * 比較対象リスト作成
 * @param {reservationData} reservation: 現在の予約オブジェクト
 * @returns {Array<reservationData>} 比較対象の予約の配列
 */
function getComparisonReservations(reservation) {
  return reservationsList.map((item) => {
    if (item.reservationId === reservation.reservationId) {
      return reservation;
    }
    return item;
  });
}

/**
 * 日時をフォーマットする(YYYY/MM/DD HH:MM:SS)
 * @param {string} value: フォーマットする日時
 * @returns {string} フォーマットされた日時
 */
function formatDateTime(value) {
  if (!value) return '-';

  const date = new Date(value);

  return `${date.getFullYear()}
      /${String(date.getMonth() + 1).padStart(2, '0')}
      /${String(date.getDate()).padStart(2, '0')}
      ${String(date.getHours()).padStart(2, '0')}
      :${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * 予約の重複情報を表示する
 * @param {Array<overlapInfo>} overlapInfos: 重複情報の配列
 * @returns {string} HTML文字列
 */
function getOverlapMemo(overlapInfos) {
  if (overlapInfos.length === 0) {
    return '✅ 利用予定';
  }

  let html = `
    <span class="warning-icon">⚠</span> 重複 ${overlapInfos.length}件<br>`;
    overlapInfos.forEach((item) => {
      html += `<br>
      ・⇔<span class="adjust-department">${getDepartmentName(item.departmentId)}</span>と重複している日時<br>
      ${formatDateTime(String(item.overlapStart))}～${formatDateTime(String(item.overlapEnd))}<br>
      `;
    });

  return html;
}

/**
 * 予約行を生成する
 * @param {reservationData} reservation: 現在の予約オブジェクト
 * @param {string} classPriority: 優先順位のクラス名
 * @param {string} classDepartmentChange: 部署変更のクラス名
 * @param {boolean} isOtherReservation: 他の予約かどうか
 * @param {Array<overlapInfo>} overlapInfos: 重複情報の配列
 * @returns {string} html文字列
 */
function renderReservationRow(reservation, classPriority, classDepartmentChange, isOtherReservation, overlapInfos) {
  return `
  <tr class="${classPriority} ${classDepartmentChange}">
    <td>
      ${getDepartmentName(reservation.departmentId)}
    </td>
    <td>
      ${formatDateTime(reservation.startDateTime)}
    </td>
    <td>
      ${formatDateTime(reservation.endDateTime)}
    </td>
    <td class="memo-cell">
      ${getOverlapMemo(overlapInfos)}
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
