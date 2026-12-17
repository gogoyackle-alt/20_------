(() => {
  'use strict';

  // =========================
  // DOM要素
  // =========================

  const departmentNameInput =
    /** @type {HTMLInputElement} */
    (document.getElementById('departmentName'));

  const addBtn =
    /** @type {HTMLButtonElement} */
    (document.getElementById('addBtn'));

  const departmentList =
    /** @type {HTMLDivElement} */
    (document.getElementById('departmentList'));

  // =========================
  // 画面固有データ
  // =========================

  /** @type {Array<departmentData>} */
  let departments = [];

  // =========================
  // 初期化
  // =========================

  /**
   * 部署データを初期化する
   */
  function initializeDepartments() {
    const savedData = localStorage.getItem(DEPARTMENT_STORAGE_KEY);

    if (savedData) {
      try {
        /** @type {Array<departmentData>} */
        const parsedData = JSON.parse(savedData);

        if (Array.isArray(parsedData)) {
          departments = parsedData;
          return;
        }
      } catch (error) {
        console.error('部署データの読み込みに失敗しました', error);
      }
    }

    // 保存データがない場合はマスタを初期データにする
    departments = getDepartments().map((item) => ({
      ...item
    }));

    saveDepartments();
  }

  /**
   * 画面を初期化する
   */
  function initialize() {
    initializeDepartments();

    // 予約データを共通処理で読み込む
    loadReservations();

    renderDepartmentList();
  }

  // =========================
  // データ保存
  // =========================

  /**
   * 部署データを保存する
   */
  function saveDepartments() {
    localStorage.setItem(DEPARTMENT_STORAGE_KEY, JSON.stringify(departments));
  }

  // =========================
  // 部署ID採番
  // =========================

  /**
   * 新しい部署IDを取得する
   *
   * @returns {string} 新しい部署ID
   */
  function createDepartmentId() {
    let number = 1;

    const departmentIds = new Set(
      departments.map((item) => item.id)
    );

    while (
      departmentIds.has(`DEP${String(number).padStart(3, '0')}`)
    ) {
      number++;
    }

    return `DEP${String(number).padStart(3, '0')}`;
  }

  // =========================
  // 部署追加
  // =========================

  /**
   * 新しい部署を追加する
   */
  function addDepartment() {
    const departmentName = departmentNameInput.value.trim();

    if (!departmentName) {
      alert('部署名を入力してください。');
      departmentNameInput.focus();
      return;
    }

    // 同名の部署がないか確認
    if (departments.some((item) => item.name === departmentName)) {
      alert('同名の部署が既に登録されています。');
      departmentNameInput.focus();
      return;
    }

    departments.push({
      id: createDepartmentId(),
      name: departmentName,
      status: 'active'
    });

    saveDepartments();

    departmentNameInput.value = '';

    renderDepartmentList();
    departmentNameInput.focus();
  }

  // =========================
  // 予約情報取得
  // =========================

  /**
   * 指定した部署の予約情報を取得する
   *
   * @param {string} departmentId 部署ID
   * @returns {Array<reservationData>} 予約情報
   */
  function getReservationInfo(departmentId) {
    return reservationsList.filter((reservation) => reservation.departmentId === departmentId);
  }

  /**
   * 部署の状態に応じたCSSクラスを取得する
   *
   * @param {string} status 部署の状態
   * @returns {string} CSSクラス名
   */
  function getStatusClass(status) {
    switch (status) {
      case 'active':
        return 'status-active';

      case 'inactive':
        return 'status-inactive';

      case 'abolished':
        return 'status-abolished';

      default:
        return '';
    }
  }

  // =========================
  // 部署一覧表示
  // =========================

  /**
   * 部署一覧を表示する
   */
  function renderDepartmentList() {
    departmentList.replaceChildren();

    const fragment = document.createDocumentFragment();

    // 部署ID順に並べ替える（元の配列は変更しない）
    const sortedDepartments = [...departments].sort((a, b) => a.id.localeCompare(b.id));

    sortedDepartments.forEach((department) => {
      const card = document.createElement('article');
      card.className = 'department-card';

      // =========================
      // 部署ID・部署名
      // =========================

      const departmentHeader = document.createElement('div');
      departmentHeader.className = 'department-header';

      // 部署ID（表示専用）
      const departmentId = document.createElement('div');
      departmentId.className = 'department-id';
      departmentId.textContent = department.id;

      // 部署名
      const departmentName = document.createElement('div');
      departmentName.className = 'department-name';
      departmentName.textContent = department.name;

      departmentHeader.append(departmentId, departmentName);

      // =========================
      // 状態変更エリア
      // =========================

      const statusArea = document.createElement('div');
      statusArea.className = 'status-area';

      const statusId = `status-${department.id}`;

      const statusLabel = document.createElement('label');
      statusLabel.htmlFor = statusId;
      statusLabel.textContent = '状態';

      const statusSelect = document.createElement('select');
      statusSelect.id = statusId;
      statusSelect.className = 'status-select';
      statusSelect.dataset.departmentId = department.id;

      const statusOptions = [
        { value: 'active', text: '有効' },
        { value: 'inactive', text: '休止' },
        { value: 'abolished', text: '廃止' }
      ];

      statusOptions.forEach((optionData) => {
        const option = document.createElement('option');

        option.value = optionData.value;
        option.textContent = optionData.text;
        option.selected = department.status === optionData.value;

        statusSelect.append(option);
      });

      statusSelect.classList.add(getStatusClass(department.status));

      statusArea.append(statusLabel, statusSelect);

      // =========================
      // 削除ボタン
      // =========================

      const deleteArea = document.createElement('div');
      deleteArea.className = 'delete-area';

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'delete-btn';
      deleteBtn.dataset.action = 'delete';
      deleteBtn.dataset.departmentId = department.id;
      deleteBtn.textContent = '部署削除';

      deleteArea.append(deleteBtn);

      // =========================
      // カードに追加
      // =========================

      card.append(departmentHeader, statusArea, deleteArea);

      fragment.append(card);
    });

    departmentList.append(fragment);
  }

  // =========================
  // 状態更新
  // =========================

  /**
   * 部署の状態を更新する
   *
   * @param {string} id 部署ID
   * @param {string} status 新しい状態
   */
  function updateStatus(id, status) {
    const department = departments.find((item) => item.id === id);

    if (!department) {
      return;
    }

    const validStatuses = [
      'active',
      'inactive',
      'abolished'
    ];

    if (!validStatuses.includes(status)) {
      return;
    }

    department.status = status;

    saveDepartments();

    renderDepartmentList();
  }

  // =========================
  // 部署削除
  // =========================

  /**
   * 部署を削除する
   *
   * @param {string} id 部署ID
   */
  function deleteDepartment(id) {
    const department = departments.find((item) => item.id === id);

    if (!department) {
      return;
    }

    // 予約情報を確認
    const reservationInfo = getReservationInfo(id);

    if (reservationInfo.length > 0) {
      const reservationList = reservationInfo
        .map((item) => {
          const departmentName = getDepartmentName(item.departmentId);

          return [
            `・${departmentName}`,
            `${formatDateTime(new Date(item.startDateTime))}`,
            `～ ${formatDateTime(new Date(item.endDateTime))}`
          ].join('\n');
        })
        .join('\n\n');

      alert(
        `「${department.name}」には` +
          `${reservationInfo.length}件の予約が登録されているため削除できません。\n\n` +
          `予約一覧:\n\n${reservationList}\n\n` +
          '予約者へ事情を説明し、\n' +
          '予約変更または取消を行ってください。'
      );

      return;
    }

    if (!confirm(`次の部署を削除しますか？\n\n` + `部署ID：${department.id}\n` + `部署名：${department.name}`)) {
      return;
    }

    const index = departments.findIndex((item) => item.id === id);

    if (index === -1) {
      return;
    }

    departments.splice(index, 1);

    saveDepartments();

    renderDepartmentList();
  }

  // =========================
  // イベント登録
  // =========================

  // 部署追加
  addBtn.addEventListener('click', addDepartment);

  // Enterキーでも部署追加
  departmentNameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      addDepartment();
    }
  });

  // 部署削除（イベント委譲）
  departmentList.addEventListener('click', (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const button = target.closest('button[data-action="delete"]');

    if (!(button instanceof HTMLButtonElement)) {
      return;
    }

    const id = button.dataset.departmentId;

    if (!id) {
      return;
    }

    deleteDepartment(id);
  });

  // 状態変更（イベント委譲）
  departmentList.addEventListener('change', (event) => {
    const target = event.target;

    if (!(target instanceof HTMLSelectElement)) {
      return;
    }

    const id = target.dataset.departmentId;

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
