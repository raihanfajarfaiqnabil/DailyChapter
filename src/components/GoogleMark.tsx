/** Berkas logo resmi dari server Google, dipakai sesuai tombol masuk Google. */
export const GoogleMark = () => (
  <img className="g-mark" src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" onError={(e) => { e.currentTarget.hidden = true; }} />
);
