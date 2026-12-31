// "How to play" cards: short, friendly rules for every game, in Vietnamese and English.
export const HOWTO = {
  chess: {
    goal: ['Chiếu hết vua của bạn: vua bị tấn công mà không thoát được.', 'Checkmate the other king: it is attacked and cannot escape.'],
    steps: [
      ['♙ Tốt đi thẳng 1 ô (lần đầu được đi 2 ô) và ăn chéo. Đến hàng cuối thì phong cấp!', '♙ Pawns walk 1 square forward (2 on their first move) and capture diagonally. Reach the end to promote!'],
      ['♘ Mã nhảy hình chữ L và có thể nhảy qua quân khác.', '♘ Knights jump in an L shape and can hop over pieces.'],
      ['♗ Tượng đi chéo, ♖ xe đi thẳng, ♕ hậu đi cả hai kiểu.', '♗ Bishops slide diagonally, ♖ rooks slide straight, ♕ the queen does both.'],
      ['♔ Vua đi 1 ô mỗi hướng. Đừng để vua bị chiếu!', '♔ The king steps 1 square any way. Keep it out of check!'],
      ['Chạm vào một quân để thấy các ô nó đi được.', 'Tap a piece to see where it can go.'],
    ],
  },
  xiangqi: {
    goal: ['Bắt tướng của bạn: tướng bị chiếu mà không còn nước đỡ.', 'Trap the other general: it is in check with no way out.'],
    steps: [
      ['Quân đi trên giao điểm. Tướng 帥 và sĩ 仕 ở trong cung (ô có đường chéo).', 'Pieces stand on the points. The general 帥 and advisors 仕 stay inside the palace (the square with the X).'],
      ['Tượng 相 đi chéo 2 ô và không qua sông. Mã 傌 đi hình chữ L nhưng bị cản chân.', 'Elephants 相 move 2 points diagonally and never cross the river. Horses 傌 move in an L but can be blocked.'],
      ['Xe 俥 đi thẳng bao xa cũng được. Pháo 炮 đi như xe, nhưng muốn ăn phải nhảy qua đúng 1 quân.', 'Chariots 俥 go straight as far as they like. Cannons 炮 move like chariots but capture by jumping exactly one piece.'],
      ['Tốt 兵 đi thẳng; qua sông rồi được đi ngang.', 'Soldiers 兵 go forward; after the river they may also step sideways.'],
      ['Hai tướng không được nhìn thẳng mặt nhau trên cùng một cột trống.', 'The two generals may never face each other on an open file.'],
    ],
  },
  caro: {
    goal: ['Xếp 5 quân liền nhau: ngang, dọc hoặc chéo.', 'Make 5 in a row: across, down or diagonal.'],
    steps: [
      ['X đi trước, rồi hai bên thay phiên đặt quân vào ô trống.', 'X goes first, then players take turns filling empty squares.'],
      ['Chặn ngay khi bạn có 3 hoặc 4 quân liền nhau mà hai đầu còn trống!', 'Block when the other player has 3 or 4 in a row with open ends!'],
      ['Luật Việt Nam: đúng 5 quân, và không bị chặn cả hai đầu.', 'Vietnamese rule: exactly 5, and not blocked at both ends.'],
    ],
  },
  connect4: {
    goal: ['Nối 4 đĩa cùng màu: ngang, dọc hoặc chéo.', 'Connect 4 discs of your color: across, up or diagonal.'],
    steps: [
      ['Chạm vào một cột để thả đĩa. Đĩa rơi xuống ô thấp nhất.', 'Tap a column to drop a disc. It falls to the lowest free spot.'],
      ['Cột giữa rất mạnh: đặt đĩa ở đó sớm nhé.', 'The middle column is strong: use it early.'],
      ['Nhìn trước một nước: bạn sắp nối được 4 chưa?', 'Look one move ahead: is your friend about to connect 4?'],
    ],
  },
  oanquan: {
    goal: ['Ăn được nhiều sỏi hơn bạn. Mỗi viên sỏi 1 điểm, mỗi viên quan to 10 điểm.', 'Capture more stones than your friend. Small stones are 1 point, each big mandarin stone is 10.'],
    steps: [
      ['Chạm vào một ô của mình có sỏi, rồi chọn mũi tên ◀ hoặc ▶ để rải.', 'Tap one of your squares with stones, then pick the ◀ or ▶ arrow to sow.'],
      ['Sỏi được rải lần lượt, mỗi ô một viên. Nếu ô kế tiếp có sỏi, bốc lên rải tiếp.', 'Stones are dropped one per square. If the next square has stones, pick them up and keep going.'],
      ['Gặp một ô trống mà ô sau đó có sỏi: ăn hết ô đó! Cứ "trống, đầy" thì ăn tiếp.', 'An empty square followed by a full one: capture it! Keep going while it is "empty, full".'],
      ['Gặp ô quan còn sỏi, hoặc hai ô trống liền nhau: hết lượt.', 'A mandarin square with stones, or two empty squares in a row: your turn ends.'],
      ['Hết sỏi bên mình thì lấy 5 viên đã ăn rải lại. Hết cả hai quan thì đếm điểm.', 'If your side is empty, put back 5 of your stones. When both mandarins are taken, count the points.'],
    ],
  },
  checkers: {
    goal: ['Ăn hết quân của bạn, hoặc dồn bạn đến khi không còn nước đi.', 'Capture all of the other pieces, or leave your friend with no move to make.'],
    steps: [
      ['Quân chỉ đứng trên ô tối. Đỏ đi trước, mỗi lượt đi chéo 1 ô về phía trước.', 'Pieces stay on the dark squares. Red goes first; each turn a piece steps 1 square diagonally forward.'],
      ['Ăn quân: nhảy chéo qua quân bạn sang ô trống ngay sau. Nếu ăn được thì bắt buộc phải ăn!', 'Capture by jumping diagonally over an enemy piece onto the empty square behind it. If you can capture, you must!'],
      ['Sau khi nhảy, nếu còn ăn tiếp được thì nhảy tiếp trong cùng một lượt.', 'After a jump, keep jumping in the same turn while you can.'],
      ['Lên đến hàng cuối bên kia, quân được phong vua 👑 và đi được cả tiến lẫn lùi.', 'Reach the far row and the piece is crowned king 👑: kings move forwards and backwards.'],
      ['Chạm vào một quân để thấy các ô nó đi được. Vòng đỏ là nước ăn quân.', 'Tap a piece to see where it can go. A red ring marks a capture.'],
    ],
  },
  loto: {
    goal: ['Dò số trên tờ lô tô. Hàng nào đủ 5 số được gọi thì bấm "KINH!" để thắng.', 'Mark the called numbers on your paper sheet. Fill a whole row of 5 and press "BINGO!" to win.'],
    steps: [
      ['Mỗi người cầm một tờ lô tô như ở hội chợ Tết: 3 vé xếp chồng, 9 cột, mỗi hàng 5 số, ô trống tô màu giấy.', 'Everyone holds a sheet like the ones at a Vietnamese New Year fair: three tickets one above the other, nine columns, five numbers in every row, and the empty squares in the colour of the paper.'],
      ['Nhà cái bốc từng số từ 1 đến 99 (hoặc 90) và đọc to cho mọi người.', 'The caller draws numbers from 1 to 99 (or 90) and reads each one aloud.'],
      ['Trong phòng chơi với bạn bè, chỉ màn hình của nhà cái hiện số. Người chơi lắng nghe rồi chạm vào số đó trên tờ của mình.', 'In a room with friends only the caller\'s screen shows the number. Players listen, then tap that number on their own sheet.'],
      ['Hàng còn thiếu 1 số là đang "chờ". Hồi hộp lắm!', 'A row missing just one number is "waiting". So exciting!'],
      ['Đủ 5 số một hàng: bấm KINH! thật nhanh. Nhà cái dò lại tờ của bạn; kinh hụt thì chờ 15 giây mới được kinh tiếp.', 'Five in a row: press BINGO! fast. The caller\'s screen checks your sheet; after a wrong Bingo you wait 15 seconds before the next try.'],
      ['Chơi với máy thì số hiện ngay trên màn hình, và có thể bật tự đánh dấu, đọc số, nhạc hội chợ.', 'Against the computer the number shows on your screen, and you can turn on auto-mark, the reading voice and the fair music.'],
    ],
  },
};
