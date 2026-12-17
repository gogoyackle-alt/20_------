(() => {
  'use strict';

  // =========================
  // DOM要素
  // =========================

  const equipmentNameInput =
    /** @type {HTMLInputElement} */
    (document.getElementById('equipmentName'));

  const addBtn =
    /** @type {HTMLButtonElement} */
    (document.getElementById('addBtn'));

  const equipmentList =
    /** @type {HTMLDivElement} */
    (document.getElementById('equipmentList'));

  // =========================
  // 画面固有データ
  // =========================

  /** @type {Array<equipmentData>} */
  let equipments = [];

  // =========================
  // 初期化
  // =========================

  /**
   * 備品データを初期化する
   */
  function initializeEquipments() {
    const savedData = localStorage.getItem(
      EQUIPMENT_STORAGE_KEY
    );

    if (savedData) {
      try {
        /** @type {Array<equipmentData>} */
        const parsedData = JSON.parse(savedData);

        if (Array.isArray(parsedData)) {
          equipments = parsedData;
          return;
        }
      } catch (error) {
        console.error(
          '備品データの読み込みに失敗しました',
          error
        );
      }
    }

    // 保存データがない場合はマスタを初期データにする
    equipments = getEquipments().map(item => ({
      ...item
    }));

    saveEquipments();
  }

  /**
   * 画面を初期化する
   */
  function initialize() {
    initializeEquipments();

    // 予約データを共通処理で読み込む
    loadReservations();

    renderEquipmentList();
  }

  // =========================
  // データ保存
  // =========================

  /**
   * 備品データを保存する
   */
  function saveEquipments() {
    localStorage.setItem(
      EQUIPMENT_STORAGE_KEY,
      JSON.stringify(equipments)
    );
  }

  // =========================
  // 備品ID採番
  // =========================

  /**
   * 新しい備品IDを取得する
   *
   * @returns {string} 新しい備品ID
   */
  function createEquipmentId() {
    let number = 1;

    const equipmentIds = new Set(
      equipments.map(item => item.id)
    );

    while (equipmentIds.has(
      `EQ${String(number).padStart(3, '0')}`
    )) {
      number++;
    }

    return `EQ${String(number).padStart(3, '0')}`;
  }

  // =========================
  // 備品追加
  // =========================

  /**
   * 新しい備品を追加する
   */
  function addEquipment() {
    const equipmentName = equipmentNameInput.value.trim();

    if (!equipmentName) {
      alert('備品名を入力してください。');
      equipmentNameInput.focus();
      return;
    }

    // 同名の備品がないか確認
    if (equipments.some(
      item => item.name === equipmentName
    )) {
      alert('同名の備品が既に登録されています。');
      equipmentNameInput.focus();
      return;
    }

    equipments.push({
      id: createEquipmentId(),
      name: equipmentName,
      status: 'available'
    });

    saveEquipments();

    equipmentNameInput.value = '';

    renderEquipmentList();
    equipmentNameInput.focus();
  }

  // =========================
  // 予約情報取得
  // =========================

  /**
   * 指定した備品の予約情報を取得する
   *
   * @param {string} equipmentId 備品ID
   * @returns {Array<reservationData>} 予約情報
   */
  function getReservationInfo(equipmentId) {
    return reservationsList.filter(
      reservation =>
        reservation.equipmentId === equipmentId
    );
  }

  /**
   * 備品の状態に応じたCSSクラスを取得する
   *
   * @param {string} status 備品の状態
   * @returns {string} CSSクラス名
   */
  function getStatusClass(status) {
    switch (status) {
      case 'available':
        return 'status-available';

      case 'unavailable':
        return 'status-disabled';

      case 'repair':
        return 'status-broken';

      default:
        return '';
    }
  }

  // =========================
  // 備品一覧表示
  // =========================


  /**
   * 備品一覧を表示する
   */
  function renderEquipmentList() {
    equipmentList.replaceChildren();

    const fragment = document.createDocumentFragment();

    // 備品ID順に並べ替える（元の配列は変更しない）
    const sortedEquipments = [...equipments].sort(
      (a, b) => a.id.localeCompare(b.id)
    );

    sortedEquipments.forEach(equipment => {
      const card = document.createElement('article');
      card.className = 'equipment-card';

      // =========================
      // 備品ID・備品名
      // =========================

      const equipmentHeader = document.createElement('div');
      equipmentHeader.className = 'equipment-header';

      // 備品ID（表示専用）
      const equipmentId = document.createElement('div');
      equipmentId.className = 'equipment-id';
      equipmentId.textContent = equipment.id;

      // 備品名
      const equipmentName = document.createElement('div');
      equipmentName.className = 'equipment-name';
      equipmentName.textContent = equipment.name;

      equipmentHeader.append(
        equipmentId,
        equipmentName
      );

      // =========================
      // 状態変更エリア
      // =========================

      const statusArea = document.createElement('div');
      statusArea.className = 'status-area';

      const statusId = `status-${equipment.id}`;

      const statusLabel = document.createElement('label');
      statusLabel.htmlFor = statusId;
      statusLabel.textContent = '状態';

      const statusSelect = document.createElement('select');
      statusSelect.id = statusId;
      statusSelect.className = 'status-select';
      statusSelect.dataset.equipmentId = equipment.id;

      const statusOptions = [
        { value: 'available', text: '利用可' },
        { value: 'unavailable', text: '利用不可' },
        { value: 'repair', text: '修理中' }
      ];

      statusOptions.forEach(optionData => {
        const option = document.createElement('option');

        option.value = optionData.value;
        option.textContent = optionData.text;
        option.selected =
          equipment.status === optionData.value;

        statusSelect.append(option);
      });

      statusSelect.classList.add(
        getStatusClass(equipment.status)
      );

      statusArea.append(
        statusLabel,
        statusSelect
      );

      // =========================
      // 削除ボタン
      // =========================

      const deleteArea = document.createElement('div');
      deleteArea.className = 'delete-area';

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'delete-btn';
      deleteBtn.dataset.action = 'delete';
      deleteBtn.dataset.equipmentId = equipment.id;
      deleteBtn.textContent = '備品削除';

      deleteArea.append(deleteBtn);

      // =========================
      // カードに追加
      // =========================

      card.append(
        equipmentHeader,
        statusArea,
        deleteArea
      );

      fragment.append(card);
    });

    equipmentList.append(fragment);
  }

  // =========================
  // 状態更新
  // =========================

  /**
   * 備品の状態を更新する
   *
   * @param {string} id 備品ID
   * @param {string} status 新しい状態
   */
  function updateStatus(id, status) {
    const equipment = equipments.find(
      item => item.id === id
    );

    if (!equipment) {
      return;
    }

    const validStatuses = [
      'available',
      'unavailable',
      'repair'
    ];

    if (!validStatuses.includes(status)) {
      return;
    }

    equipment.status = status;

    saveEquipments();

    renderEquipmentList();
  }

  // =========================
  // 備品削除
  // =========================

  /**
   * 備品を削除する
   *
   * @param {string} id 備品ID
   */
  function deleteEquipment(id) {
    const equipment = equipments.find(
      item => item.id === id
    );

    if (!equipment) {
      return;
    }

    // 予約情報を確認
    const reservationInfo = getReservationInfo(id);

    if (reservationInfo.length > 0) {
      const reservationList = reservationInfo
        .map(item => {
          const departmentName =
            getDepartmentName(item.departmentId);

          return [
            `・${departmentName}`,
            `${formatDateTime(new Date(item.startDateTime))}`,
            `～ ${formatDateTime(new Date(item.endDateTime))}`
          ].join('\n');
        })
        .join('\n\n');

      alert(
        `「${equipment.name}」には` +
        `${reservationInfo.length}件の予約が登録されているため削除できません。\n\n` +
        `予約一覧:\n\n${reservationList}\n\n` +
        '予約者へ事情を説明し、\n' +
        '予約変更または取消を行ってください。'
      );

      return;
    }

    if (!confirm(
      `次の備品を削除しますか？\n\n` +
      `備品ID：${equipment.id}\n` +
      `備品名：${equipment.name}`
    )) {
      return;
    }

    const index = equipments.findIndex(
      item => item.id === id
    );

    if (index === -1) {
      return;
    }

    equipments.splice(index, 1);

    saveEquipments();

    renderEquipmentList();
  }

  // =========================
  // イベント登録
  // =========================

  // 備品追加
  addBtn.addEventListener('click', addEquipment);

  // Enterキーでも備品追加
  equipmentNameInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      addEquipment();
    }
  });

  // 備品削除（イベント委譲）
  equipmentList.addEventListener('click', event => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const button = target.closest(
      'button[data-action="delete"]'
    );

    if (!(button instanceof HTMLButtonElement)) {
      return;
    }

    const id = button.dataset.equipmentId;

    if (!id) {
      return;
    }

    deleteEquipment(id);
  });

  // 状態変更（イベント委譲）
  equipmentList.addEventListener('change', event => {
    const target = event.target;

    if (!(target instanceof HTMLSelectElement)) {
      return;
    }

    const id = target.dataset.equipmentId;

    if (!id) {
      return;
    }

    updateStatus(id, target.value);
  });

  // =========================
  // 起動
  // =========================

  initialize();
  /** @type {HTMLSpanElement} */
  (document.getElementById('footerSuperviseDepartment')).textContent = getDepartmentName('DEP001');

})();
