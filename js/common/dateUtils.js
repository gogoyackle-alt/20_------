// 厳格モード宣言
'use strict';

/* 日付フォーマット用のIntl.DateTimeFormatオブジェクトを作成 */
const formatters = {
    fullDate: new Intl.DateTimeFormat("ja-JP", {
        dateStyle: "full"
    }),

    shortDate: new Intl.DateTimeFormat("ja-JP", {
        dateStyle: "short"
    }),

    dateTime: new Intl.DateTimeFormat("ja-JP", {
        dateStyle: "short",
        timeStyle: "short"
    })
};

/** 日付をfull(yyyy年mm月dd日 曜日)スタイルにフォーマットする関数
 * @param {Date} date - フォーマットする日付オブジェクト
 * @returns {string} フォーマットされた日付文字列
 */
function formatFullDate(date) {

  const dateObj = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(dateObj.getTime())) {
      throw new TypeError("Invalid date value");
  }

  return formatters.fullDate.format(dateObj);
}

/** 日付をshort(yyyy/MM/dd)スタイルにフォーマットする関数
 * @param {Date} date - フォーマットする日付オブジェクト
 * @returns {string} フォーマットされた日付文字列
 */
function formatShortDate(date) {

  const dateObj = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(dateObj.getTime())) {
      throw new TypeError("Invalid date value");
  }

  return formatters.shortDate.format(dateObj);
}

/** 日付と時刻をshortスタイルにフォーマットする関数
 * @param {Date} date - フォーマットする日付オブジェクト
 * @returns {string} フォーマットされた日付文字列
 */
function formatDateTime(date) {

  const dateObj = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(dateObj.getTime())) {
      throw new TypeError("Invalid date value");
  }

  return formatters.dateTime.format(dateObj);
}
