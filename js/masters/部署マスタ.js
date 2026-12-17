// 厳格モード宣言
'use strict';

// 部署マスタ構造 = [
//  {
//    id: 'DEP001',
//    name: '部署名',
//    status: 'active' || 'inactive' || 'abolished'
//  }
//]

/**部署データ
 * @typedef {Object} departmentData
 * @property {string} id 部署ID: 'DEP001'
 * @property {string} name 部署名: '生涯学習課'
 * @property {string} status 部署ステータス: 'active' || 'inactive' || 'abolished'
 */
/**部署マスタ
 * @type {Array<departmentData>}
 */
const DEPARTMENT_MASTER = [
  {
    id: 'DEP001',
    name: '生涯学習課',
    status: 'active'
  },
  {
    id: 'DEP002',
    name: '総務課',
    status: 'active'
  },
  {
    id: 'DEP003',
    name: '危機管理対策室',
    status: 'active'
  },
  {
    id: 'DEP004',
    name: 'まちづくり課',
    status: 'active'
  },
  {
    id: 'DEP005',
    name: '住民環境課',
    status: 'active'
  },
  {
    id: 'DEP006',
    name: '子育て支援課',
    status: 'active'
  },
  {
    id: 'DEP007',
    name: '福祉介護課',
    status: 'active'
  },
  {
    id: 'DEP008',
    name: '健康づくり課',
    status: 'active'
  },
  {
    id: 'DEP009',
    name: '税務課',
    status: 'active'
  },
  {
    id: 'DEP010',
    name: '建設課',
    status: 'active'
  },
  {
    id: 'DEP011',
    name: '農林水産課',
    status: 'active'
  },
  {
    id: 'DEP012',
    name: '上水道課',
    status: 'active'
  },
  {
    id: 'DEP013',
    name: '下水道課',
    status: 'active'
  },
  {
    id: 'DEP014',
    name: '学校教育課',
    status: 'active'
  },
  {
    id: 'DEP015',
    name: '運用テスト',
    status: 'inactive'
  },
  {
    id: 'DEP099',
    name: 'その他',
    status: 'active'
  }
];

/**
 * 部署マスタを取得する
 * localStorageに保存データがあれば、そちらを優先する
 *
 * @returns {Array<departmentData>} 部署マスタ
 */
function getDepartments() {
  const savedData = localStorage.getItem(
    DEPARTMENT_STORAGE_KEY
  );

  if (savedData) {
    try {
      /** @type {Array<departmentData>} */
      const parsedData = JSON.parse(savedData);

      if (Array.isArray(parsedData)) {
        return parsedData;
      }
    } catch (error) {
      console.error(
        '部署マスタの読み込みに失敗しました',
        error
      );
    }
  }

  // 保存データがなければ初期マスタを返す
  return DEPARTMENT_MASTER;
}

/**
 * 部署IDから部署を取得する
 *
 * @param {string} id 部署ID
 * @returns {departmentData | undefined} 部署データ
 */
function getDepartmentById(id) {
  return getDepartments().find(
    department => department.id === id
  );
}

/**
 * 部署IDから部署名を取得する
 * @param {string} id 部署ID
 * @returns {string} 部署名、または空文字列
 */
function getDepartmentName(id){

    const department =
        getDepartments().find(
            department =>
                department.id === id
        );

    return department
        ? department.name
        : '';
}
