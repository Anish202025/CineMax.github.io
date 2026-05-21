function showTab(tab) {
  const loginForm  = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const loginTab   = document.getElementById('loginTab');
  const signupTab  = document.getElementById('signupTab');

  if (tab === 'login') {
    loginForm.style.display  = 'block';
    signupForm.style.display = 'none';
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
  } else {
    loginForm.style.display  = 'none';
    signupForm.style.display = 'block';
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
  }
}

function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁️';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const passInput = document.getElementById('signupPassword');
  if (passInput) {
    passInput.addEventListener('input', () => {
      const val = passInput.value;
      const bar = document.getElementById('passwordStrength');
      if (val.length === 0)      { bar.className = 'password-strength'; }
      else if (val.length < 5)   { bar.className = 'password-strength weak'; }
      else if (val.length < 8)   { bar.className = 'password-strength medium'; }
      else                       { bar.className = 'password-strength strong'; }
    });
  }
});

function handleLogin() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  const errorEl  = document.getElementById('loginError');

  if (!email || !password) {
    errorEl.textContent = '⚠️ Please fill in all fields!';
    return;
  }

  if (!validateEmail(email)) {
    errorEl.textContent = '⚠️ Please enter a valid email!';
    return;
  }

  if (password.length < 6) {
    errorEl.textContent = '⚠️ Password must be at least 6 characters!';
    return;
  }

  errorEl.textContent = '';
  const btn = document.querySelector('#loginForm .btn-submit');
  btn.textContent = '⏳ Logging in...';
  btn.disabled = true;

  setTimeout(() => {
const email = document.getElementById('loginEmail').value;
if (email === 'admin@cinemax.com') {
  window.location.href = 'admin.html';
} else {
  window.location.href = 'index.html';
}
  }, 1500);
}

function handleSignup() {
  const firstName = document.getElementById('firstName').value.trim();
  const lastName  = document.getElementById('lastName').value.trim();
  const email     = document.getElementById('signupEmail').value.trim();
  const phone     = document.getElementById('signupPhone').value.trim();
  const password  = document.getElementById('signupPassword').value.trim();
  const confirm   = document.getElementById('confirmPassword').value.trim();
  const terms     = document.getElementById('termsCheck').checked;
  const errorEl   = document.getElementById('signupError');

  if (!firstName || !lastName || !email || !phone || !password || !confirm) {
    errorEl.textContent = '⚠️ Please fill in all fields!';
    return;
  }

  if (!validateEmail(email)) {
    errorEl.textContent = '⚠️ Please enter a valid email!';
    return;
  }

  if (password.length < 8) {
    errorEl.textContent = '⚠️ Password must be at least 8 characters!';
    return;
  }

  if (password !== confirm) {
    errorEl.textContent = '⚠️ Passwords do not match!';
    return;
  }

  if (!terms) {
    errorEl.textContent = '⚠️ Please accept the Terms & Conditions!';
    return;
  }

  errorEl.textContent = '';
  const btn = document.querySelector('#signupForm .btn-submit');
  btn.textContent = '⏳ Creating account...';
  btn.disabled = true;

  setTimeout(() => {
    window.location.href = 'index.html';
  }, 1500);
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}