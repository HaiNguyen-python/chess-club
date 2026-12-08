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
};
