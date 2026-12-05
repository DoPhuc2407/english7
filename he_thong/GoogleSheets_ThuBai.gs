/**
 * GOOGLE APPS SCRIPT – THU BÀI TỰ ĐỘNG ENGLISH LEARNING STUDIO 7 (CẢ NĂM v2)
 * Tính năng mới:
 * - Tự ghi nhật ký nộp bài vào tab KetQua_CaNam (hoặc tách KetQua_HK1 / KetQua_HK2)
 * - Tự động tổng hợp sang tab BangDiem_TongHop theo từng Học sinh (Họ tên + Lớp),
 *   tính số bài đã nộp, điểm cao nhất, điểm trung bình và tự tô màu mức đạt.
 *
 * Hướng dẫn cài đặt (2 phút):
 * 1. Mở Google Sheets mới -> Tiện ích mở rộng (Extensions) -> Apps Script.
 * 2. Xóa code mẫu, dán toàn bộ đoạn code này vào và bấm Lưu (Ctrl+S).
 * 3. Bấm Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment).
 * 4. Chọn loại: Ứng dụng web (Web app)
 *    - Thực thi dưới dạng: Tôi (Me)
 *    - Ai có quyền truy cập: Bất kỳ ai (Anyone)
 * 5. Bấm Triển khai -> Sao chép đường dẫn URL (.../exec).
 * 6. Dán URL vào nút "Link thu bài" trong giao diện Giáo viên, HOẶC gắn trực tiếp vào link web:
 *    https://ten-mien-cua-ban/he_thong/student.html?sheet=URL_WEB_APP
 */

// Đổi thành true nếu muốn tách nhật ký thành 2 tab KetQua_HK1 và KetQua_HK2:
var TACH_TAB_THEO_HK = false;

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents || '{}');
    var sem = data.semester || '';
    if (!sem && data.lesson) {
      var m = String(data.lesson).match(/Unit\s*(\d+)|Review\s*(\d+)/i);
      if (m) {
        var num = Number(m[1] || 0), rev = Number(m[2] || 0);
        sem = (num >= 7 || rev >= 3) ? 'HK2' : 'HK1';
      }
    }
    if (!sem) sem = 'Cả năm';

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = TACH_TAB_THEO_HK ? (sem === 'HK2' ? 'KetQua_HK2' : 'KetQua_HK1') : 'KetQua_CaNam';
    var sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Thời gian', 'Học kỳ', 'Họ tên', 'Lớp', 'Unit / Tiết', 'Điểm', 'Tổng câu', 'Tiến độ Cả năm', 'Tóm tắt chi tiết']);
      sheet.getRange(1, 1, 1, 9).setFontWeight('bold').setBackground('#187e78').setFontColor('#ffffff');
      sheet.setFrozenRows(1);
    }

    var now = new Date();
    var scoreNum = (data.score !== '' && data.score !== undefined && !isNaN(Number(data.score))) ? Number(data.score) : '';
    var totalNum = (data.total !== '' && data.total !== undefined && !isNaN(Number(data.total))) ? Number(data.total) : '';

    sheet.appendRow([
      now,
      sem,
      data.name || '',
      data.className || '',
      data.lesson || '',
      scoreNum,
      totalNum,
      data.progress || '',
      data.summary || ''
    ]);

    // Tự động cập nhật bảng tổng hợp BangDiem_TongHop
    updateSummarySheet(ss, now, data.name || 'Chưa nhập', data.className || 'Chưa nhập', scoreNum, totalNum, data.progress || '');

    return ContentService.createTextOutput(JSON.stringify({ ok: true, sheet: sheetName }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function updateSummarySheet(ss, now, name, className, scoreNum, totalNum, progress) {
  var sumSheet = ss.getSheetByName('BangDiem_TongHop') || ss.insertSheet('BangDiem_TongHop');
  if (sumSheet.getLastRow() === 0) {
    sumSheet.appendRow(['Họ tên', 'Lớp', 'Số lượt nộp', 'Điểm TB (thang 10)', 'Điểm cao nhất (thang 10)', 'Tiến độ gần nhất', 'Cập nhật lúc']);
    sumSheet.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#125c58').setFontColor('#ffffff');
    sumSheet.setFrozenRows(1);
  }
  var pct10 = (scoreNum !== '' && totalNum !== '' && totalNum > 0) ? Math.round((scoreNum / totalNum) * 100) / 10 : null;
  var rows = sumSheet.getDataRange().getValues();
  var keyName = String(name).trim().toLowerCase();
  var keyCls = String(className).trim().toLowerCase();
  var targetRow = -1;
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim().toLowerCase() === keyName && String(rows[i][1]).trim().toLowerCase() === keyCls) {
      targetRow = i + 1;
      break;
    }
  }
  if (targetRow === -1) {
    sumSheet.appendRow([name, className, 1, pct10 !== null ? pct10 : '', pct10 !== null ? pct10 : '', progress, now]);
    targetRow = sumSheet.getLastRow();
  } else {
    var oldCount = Number(rows[targetRow - 1][2]) || 0;
    var oldAvg = rows[targetRow - 1][3] !== '' ? Number(rows[targetRow - 1][3]) : null;
    var oldMax = rows[targetRow - 1][4] !== '' ? Number(rows[targetRow - 1][4]) : null;
    var newCount = oldCount + 1;
    var newAvg = oldAvg;
    var newMax = oldMax;
    if (pct10 !== null) {
      newAvg = oldAvg === null ? pct10 : Math.round(((oldAvg * oldCount + pct10) / newCount) * 10) / 10;
      newMax = oldMax === null ? pct10 : Math.max(oldMax, pct10);
    }
    sumSheet.getRange(targetRow, 3, 1, 5).setValues([[newCount, newAvg !== null ? newAvg : '', newMax !== null ? newMax : '', progress, now]]);
  }
  // Tô màu điểm TB theo mức đạt
  var avgCell = sumSheet.getRange(targetRow, 4);
  var val = avgCell.getValue();
  if (val !== '' && !isNaN(Number(val))) {
    var v = Number(val);
    if (v >= 8) avgCell.setBackground('#e7f7ef').setFontColor('#115e3b');
    else if (v >= 5) avgCell.setBackground('#fff4e2').setFontColor('#9a4e05');
    else avgCell.setBackground('#fdecec').setFontColor('#991b1b');
  }
}
