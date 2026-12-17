
'use strict';

(() => {
  'use strict';

  /**
   * 印刷ページを初期化するイベントリスナーを登録
   */
  window.addEventListener(
    'DOMContentLoaded',
    initializePrintPage
  );

  /**
   * 印刷ページを初期化する
   */
  function initializePrintPage() {
    renderPrintTable();
  }



  /**
   * 印刷用カレンダーを描画する
   */
  function renderPrintTable() {

    // 予約データを読み込む
    loadReservations();

    // 現在の年月
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    // 表示対象の年月範囲を取得
    const monthRange = getReservationMonthRange(
      currentYear,
      currentMonth
    );

    const printArea =
      /** @type {HTMLDivElement} */ (
        document.getElementById('printArea')
      );

    // 表示範囲の開始月・終了月
    const startDate = new Date(
      monthRange.startYear,
      monthRange.startMonth,
      1
    );

    const endDate = new Date(
      monthRange.endYear,
      monthRange.endMonth,
      1
    );

    // 月一覧を作成
    /** @type {{year: number, month: number, id: string}[]} */
    const months = [];

    const targetDate = new Date(startDate);

    while (targetDate <= endDate) {

      const year = targetDate.getFullYear();
      const month = targetDate.getMonth();

      months.push({
        year,
        month,
        id: formatMonthId(year, month)
      });

      targetDate.setMonth(targetDate.getMonth() + 1);
    }

    // 前月・翌月の移動先
    const previousDate = new Date(
      currentYear,
      currentMonth - 1,
      1
    );

    const nextDate = new Date(
      currentYear,
      currentMonth + 1,
      1
    );

    // 表示範囲内かどうか
    const hasPreviousMonth =
      previousDate >= startDate &&
      previousDate <= endDate;

    const hasNextMonth =
      nextDate >= startDate &&
      nextDate <= endDate;

    // ナビゲーションのHTML
    let html = `
      <h1>備品予約一覧</h1>

      <nav class="month-navigation">

        ${
          hasPreviousMonth
            ? `
              <a href="#month-${formatMonthId(
                currentYear,
                currentMonth - 1
              )}">前月</a>
            `
            : `
              <span class="disabled">前月</span>
            `
        }

        <a href="#month-${formatMonthId(
          currentYear,
          currentMonth
        )}">当月</a>

        ${
          hasNextMonth
            ? `
              <a href="#month-${formatMonthId(
                currentYear,
                currentMonth + 1
              )}">翌月</a>
            `
            : `
              <span class="disabled">翌月</span>
            `
        }

        <select
          id="monthSelect"
          aria-label="表示する月を選択"
        >
          ${months.map(item => `
            <option
              value="${item.id}"
              ${item.year === currentYear &&
                item.month === currentMonth
                  ? 'selected'
                  : ''}
            >
              ${item.year}年${item.month + 1}月
            </option>
          `).join('')}
        </select>

      </nav>

      <div class="print-months">
    `;

    // 各月のカレンダーを描画
    for (const item of months) {

      const { year, month, id } = item;

      // 対象月の最終日
      const lastDay = new Date(
        year,
        month + 1,
        0
      ).getDate();

      html += `
        <section
          class="print-month"
          id="month-${id}"
        >
          ${buildPrintTable(year, month, lastDay)}
        </section>
      `;
    }

    html += `
      </div>
    `;

    printArea.innerHTML = html;

    // 月選択プルダウンのイベント登録
    const monthSelect =
      /** @type {HTMLSelectElement} */ (
        document.getElementById('monthSelect')
      );

    monthSelect.addEventListener('change', () => {

      const targetMonth = document.getElementById(
        `month-${monthSelect.value}`
      );

      targetMonth?.scrollIntoView({
        behavior: 'auto',
        block: 'start'
      });
    });

    // 初期表示位置を当月にする
    const currentMonthElement =
      document.getElementById(
        `month-${formatMonthId(currentYear, currentMonth)}`
      );

    currentMonthElement?.scrollIntoView({
      behavior: 'auto',
      block: 'start'
    });
  }

  /**
   * 予約データから表示対象の年月範囲を取得する
   *
   * 当月は必ず表示対象に含める。
   * 予約のない月も、最初と最後の月の間は連続表示する。
   *
   * @param {number} currentYear 現在の年
   * @param {number} currentMonth 現在の月（0～11）
   * @returns {{
   *   startYear: number,
   *   startMonth: number,
   *   endYear: number,
   *   endMonth: number
   * }}
   */
  function getReservationMonthRange(
    currentYear,
    currentMonth
  ) {

    // 当月を初期値とする
    let startDate = new Date(
      currentYear,
      currentMonth,
      1
    );

    let endDate = new Date(
      currentYear,
      currentMonth,
      1
    );

    // 予約データを確認
    for (const reservation of reservationsList) {

      const start = new Date(
        reservation.startDateTime
      );

      const end = new Date(
        reservation.endDateTime
      );

      // 不正な日時や期間の予約は除外
      if (
        !Number.isFinite(start.getTime()) ||
        !Number.isFinite(end.getTime()) ||
        end <= start
      ) {
        continue;
      }

      // 開始月
      const reservationStart = new Date(
        start.getFullYear(),
        start.getMonth(),
        1
      );

      /*
       * 終了日時は含まないため、
       * 終了日時の1ミリ秒前で最終表示月を決める。
       */
      const reservationEnd = new Date(
        end.getTime() - 1
      );

      const reservationEndMonth = new Date(
        reservationEnd.getFullYear(),
        reservationEnd.getMonth(),
        1
      );

      // 最も古い月
      if (reservationStart < startDate) {
        startDate = reservationStart;
      }

      // 最も新しい月
      if (reservationEndMonth > endDate) {
        endDate = reservationEndMonth;
      }
    }

    return {
      startYear: startDate.getFullYear(),
      startMonth: startDate.getMonth(),
      endYear: endDate.getFullYear(),
      endMonth: endDate.getMonth()
    };
  }

  /**
   * 月のIDを生成する
   *
   * @param {number} year 年
   * @param {number} month 月（0～11）
   * @returns {string}
   */
  function formatMonthId(year, month) {

    const date = new Date(year, month, 1);

    const y = date.getFullYear();
    const m = String(
      date.getMonth() + 1
    ).padStart(2, '0');

    return `${y}-${m}`;
  }

  /**
   * HTMLに埋め込む文字列をエスケープする
   *
   * @param {unknown} value
   * @returns {string}
   */
  function escapeHtml(value) {

    return String(value ?? '').replace(
      /[&<>"']/g,
      (char) => {

        /** @type {Record<string, string>} */
        const entities = {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        };

        return entities[char] ?? char;
      }
    );
  }

  /**
   * 日時を表示用文字列に変換する
   *
   * @param {Date} date
   * @returns {string}
   */
  function formatDateTime(date) {

    const m = date.getMonth() + 1;
    const d = date.getDate();

    const h = String(
      date.getHours()
    ).padStart(2, '0');

    const min = String(
      date.getMinutes()
    ).padStart(2, '0');

    return `${m}/${d} ${h}:${min}`;
  }

  /**
   * 印刷用予約カレンダーを作成する
   *
   * @param {number} year 対象年
   * @param {number} month 対象月（0～11）
   * @param {number} lastDay 対象月の最終日
   * @returns {string} 印刷用HTML
   */
  function buildPrintTable(year, month, lastDay) {

    // 対象月の開始日時と翌月の開始日時
    const monthStart = new Date(
      year,
      month,
      1
    );

    const nextMonthStart = new Date(
      year,
      month + 1,
      1
    );

    // 備品マスタを取得
    const equipmentData = getEquipments();

    // 日付の見出し
    let html = `
      <table class="print-calendar">
        <thead>
          <!-- 月の見出し -->
          <tr>
            <th
              class="print-month-heading"
              colspan="${lastDay + 1}"
            >
              ${year}年${month + 1}月
            </th>
          </tr>

          <!-- 日付の見出し -->
          <tr>
            <th class="equipment-column">備品名</th>
    `;
  
    for (let day = 1; day <= lastDay; day++) {
      html += `
        <th class="day-column">${day}</th>
      `;
    }

    html += `
          </tr>
        </thead>
        <tbody>
    `;

    // 備品ごとに予約を表示
    for (const equipment of equipmentData) {

      /*
       * この備品の予約をすべて取得して並べ替える。
       * 月による絞り込み前に優先順位を判定する。
       */
      const allReservations = reservationsList
        .filter(reservation =>
          reservation.equipmentId === equipment.id
        )
        .sort(compareReservations);

      // 優先順位を取得
      const priorityMap =
        getReservationPriorityMap(allReservations);

      // 対象月と重なる予約だけを抽出
      const itemReservations = allReservations
        .map(reservation => {

          const start = new Date(
            reservation.startDateTime
          );

          const end = new Date(
            reservation.endDateTime
          );

          // 対象月と重ならない予約は除外
          if (
            start >= nextMonthStart ||
            end <= monthStart
          ) {
            return null;
          }

          return {
            reservation,
            start,
            end,
            lane: -1
          };
        })
        .filter(
          /**
           * @param {{
           *   reservation: reservationData,
           *   start: Date,
           *   end: Date,
           *   lane: number
           * } | null} item
           * @returns {item is {
           *   reservation: reservationData,
           *   start: Date,
           *   end: Date,
           *   lane: number
           * }}
           */
          item => item !== null
        );

      // 予約1件につき1レーン
      itemReservations.forEach((item, index) => {
        item.lane = index;
      });

      // レーン数
      const laneCount = Math.max(
        itemReservations.length,
        1
      );

      // 備品名
      html += `
        <tr>
          <th class="equipment-name">
            ${escapeHtml(equipment.name)}
          </th>

          <td
            class="calendar-cell"
            colspan="${lastDay}"
          >
            <div
              class="print-calendar-track"
              style="
                --day-count:${lastDay};
                grid-template-rows:repeat(${laneCount}, 28px);
              "
            >
      `;

      // 予約バーを作成
      for (const item of itemReservations) {

        const {
          reservation,
          start,
          end,
          lane
        } = item;

        // 表示位置を対象月内に収める
        const displayStart = new Date(
          Math.max(
            start.getTime(),
            monthStart.getTime()
          )
        );

        const displayEnd = new Date(
          Math.min(
            end.getTime(),
            nextMonthStart.getTime()
          )
        );

        // 開始日
        const startDay = displayStart.getDate();

        // 終了日（終了日時の直前）
        const endDay = new Date(
          displayEnd.getTime() - 1
        ).getDate();

        // 優先順位
        const priorityClass =
          priorityMap.get(
            reservation.reservationId
          ) ?? 'priority-none';

        // 部署名
        const departmentName =
          getDepartmentName(
            reservation.departmentId
          );

        // 開始・終了日時
        const startLabel = formatDateTime(start);
        const endLabel = formatDateTime(end);

        html += `
          <div
            class="print-reservation-bar ${priorityClass}"
            style="
              grid-column:${startDay} / ${endDay + 1};
              grid-row:${lane + 1};
            "
          >
            <div class="print-reservation-content">

              <span class="print-start">
                ${escapeHtml(startLabel)}
              </span>

              <span class="print-department">
                ${escapeHtml(departmentName)}
              </span>

              <span class="print-end">
                ${escapeHtml(endLabel)}
              </span>

            </div>
          </div>
        `;
      }

      html += `
              </div>
            </td>
          </tr>
      `;
    }

    html += `
        </tbody>
      </table>
    `;

    return html;
  }

})();

