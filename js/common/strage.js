// 厳格モード宣言
'use strict';

// 予約データ構造
// const reservationsList = [
//    {
//      reservationId: "...",
//      equipmentId: "EQ001",
//      departmentId: "DEP001",
//      startDateTime: "...",
//      endDateTime: "..."
//    }
//  ];
/**予約データ
 * @typedef {Object} reservationData
 * @property {string} reservationId 予約ID: "..."
 * @property {string} equipmentId 備品ID: "EQ001"
 * @property {string} departmentId 部署ID: "DEP001"
 * @property {string} startDateTime 開始日時: "..."
 * @property {string} endDateTime 終了日時 "..."
 */

/**予約データリスト
 * @type {Array<reservationData>}
 */
const reservationsList = [];

/**備品マスタローカルストレージキー 
 * @type {string}
 */
const EQUIPMENT_STORAGE_KEY = 'equipmentMaster';

/**部署マスタローカルストレージキー
 * @type {string}
 */
const DEPARTMENT_STORAGE_KEY = 'departmentMaster';

/** 
 * 予約データローカルストレージキー
 * @type {string}
 */
const RESERVATION_STORAGE_KEY = 'equipmentReservations';

/** 
 * 予約データをローカルストレージから読み込みreservationsListに格納する
 */
function loadReservations() {
  //画面表示予約リスト初期化
  reservationsList.length = 0;

  //localStorageからRESERVATION_STORAGE_KEYを取得しsavedDataに格納
  const savedData = localStorage.getItem(
      RESERVATION_STORAGE_KEY
    );

  if (!savedData) {
    return;
  }
  try {
    /**
     * savedDataをJSON形式からJavaオブジェクトにデコードし、parsedDataに設定
     *  @type {Array<reservationData>}
     */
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

/** 
 * 予約データをローカルストレージに保存する
 * @param {Array<reservationData>} saveList - 保存する予約データの配列
 */
function saveReservations(saveList) {
  localStorage.setItem(
    RESERVATION_STORAGE_KEY,
    JSON.stringify(saveList)
  );
}
