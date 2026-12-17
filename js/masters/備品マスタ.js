// 厳格モード宣言
'use strict';

//  備品マスタ構造 = [
//    {
//      id: 'EQ001',
//      name: '備品名',
//      status: 'available' || 'repair' || 'unavailable'
//    }
//  ]

/**備品データ
 * @typedef {Object} equipmentData
 * @property {string} id 備品ID: 'EQ001'
 * @property {string} name 備品名: '展示パネル'
 * @property {string} status 備品ステータス: 'available' || 'repair' || 'unavailable'
 */
/**備品マスタ
 * @type {Array<equipmentData>}
 */
const EQUIPMENT_MASTER = [
  {
    id: 'EQ001',
    name: '展示パネル',
    status: 'available'
  },
  {
    id: 'EQ002',
    name: 'パネル脚',
    status: 'available'
  },
  {
    id: 'EQ003',
    name: '机',
    status: 'available'
  },
  {
    id: 'EQ004',
    name: '椅子',
    status: 'available'
  },
  {
    id: 'EQ005',
    name: 'プロジェクター①',
    status: 'unavailable'
  },
  {
    id: 'EQ006',
    name: 'プロジェクター②',
    status: 'available'
  },
  {
    id: 'EQ007',
    name: 'テレビ(ロビー)',
    status: 'available'
  },
  {
    id: 'EQ008',
    name: 'テレビ(応接室)',
    status: 'available'
  },
  {
    id: 'EQ009',
    name: 'DVDデッキ',
    status: 'available'
  },
  {
    id: 'EQ010',
    name: 'スクリーン',
    status: 'available'
  },
  {
    id: 'EQ011',
    name: 'ポータブルアンプ',
    status: 'available'
  },
  {
    id: 'EQ012',
    name: 'ドラムコード①',
    status: 'available'
  },
  {
    id: 'EQ013',
    name: 'ドラムコード②',
    status: 'available'
  },
  {
    id: 'EQ014',
    name: 'ドラムコード③',
    status: 'available'
  },
  {
    id: 'EQ015',
    name: 'マイクスタンド',
    status: 'available'
  },
  {
    id: 'EQ016',
    name: '紅白幕',
    status: 'available'
  },
  {
    id: 'EQ099',
    name: 'その他',
    status: 'available'
  }
];


/**
 * 備品マスタを取得する
 * localStorageに保存データがあれば、そちらを優先する
 *
 * @returns {Array<equipmentData>} 備品マスタ
 */
function getEquipments() {
  const savedData = localStorage.getItem(
    EQUIPMENT_STORAGE_KEY
  );

  if (savedData) {
    try {
      /** @type {Array<equipmentData>} */
      const parsedData = JSON.parse(savedData);

      if (Array.isArray(parsedData)) {
        return parsedData;
      }
    } catch (error) {
      console.error(
        '備品マスタの読み込みに失敗しました',
        error
      );
    }
  }

  // 保存データがなければ初期マスタを返す
  return EQUIPMENT_MASTER;
}

/**
 * IDに基づいて備品を取得する
 * @param {string} id 備品ID
 * @returns {Object|undefined|null} 備品データ、またはnull
 */
function getEquipmentById(id) {
    return EQUIPMENT_MASTER.find(
        equipment => equipment.id === id
    );
}
