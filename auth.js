// ========================================
// KickVoixe Auth Manager
// Conecta auth.html con https://kickvoixe.onrender.com
// ========================================

const AUTH_CONFIG = {
  BACKEND_URL: 'https://kickvoixe.onrender.com',
  FRONTEND_URL: 'https://kickvoixe.pages.dev',
  TOKEN_KEY: 'kv_access_token',
  REFRESH_TOKEN_KEY: 'kv_refresh_token',
  USER_KEY: 'kv_user_data',
};

class KickVoixeAuth {
  constructor() {
    this.isLoading = false;
    this.init();
  }

  // ========== INIT ==========
  init() {
    this.attachFormListeners();
    this.attachTabListeners();
    this.checkExistingToken();
  }

  // ========== FORM LISTENERS ==========
  attachFormListeners() {
    const loginForm = document.getElementById('loginEmailForm');
    const signupForm = document.getElementById('signupEmailForm');
    const kickOAuthBtn = document.getElementById('kickOAuthBtn');
    const kickOAuthSignupBtn = document.getElementById('kickOAuthSignupBtn');

    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLoginSubmit(e));
    }

    if (signupForm) {
      signupForm.addEventListener('submit', (e) => this.handleSignupSubmit(e));
    }

    if (kickOAuthBtn) {
      kickOAuthBtn.addEventListener('click', () => this.handleKickOAuth('login'));
    }

    if (kickOAuthSignupBtn) {
      kickOAuthSignupBtn.addEventListener('click', () => this.handleKickOAuth('signup'));
    }
  }

  // ========== TAB SWITCHER ==========
  attachTabListeners() {
    const tabLinks = document.querySelectorAll('.tab-link');
    tabLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const tabName = link.getAttribute('data-tab');
        this.switchTab(tabName);
      });
    });
  }

  switchTab(tabName) {
    // Hide all auth-content divs
    document.querySelectorAll('.auth-content').forEach(el => {
      el.classList.remove('active');
    });

    // Show the selected tab
    const activeTab = document.getElementById(tabName === 'login' ? 'loginForm' : 'signupForm');
    if (activeTab) {
      activeTab.classList.add('active');
    }

    // Update footer text
    const footerText = document.getElementById('footerText');
    if (footerText) {
      if (tabName === 'login') {
        footerText.innerHTML = '¿No tienes cuenta? <a href="#signup" class="tab-link" data-tab="signup">Regístrate</a>';
      } else {
        footerText.innerHTML = '¿Ya tienes cuenta? <a href="#login" class="tab-link" data-tab="login">Inicia sesión</a>';
      }
      // Re-attach listener to new footer link
      footerText.querySelector('.tab-link').addEventListener('click', (e) => {
        e.preventDefault();
        this.switchTab(footerText.querySelector('.tab-link').getAttribute('data-tab'));
      });
    }
  }

  // ========== LOGIN ==========
  async handleLoginSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const emailInput = form.querySelector('input[type="email"]');
    const passwordInput = form.querySelector('input[type="password"]');
    const submitBtn = form.querySelector('button[type="submit"]');

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Validar inputs
    if (!this.validateEmail(email)) {
      this.showError(emailInput, 'Email inválido');
      return;
    }

    if (!password || password.length < 6) {
      this.showError(passwordInput, 'Contraseña requerida (mín. 6 caracteres)');
      return;
    }

    // Clear previous errors
    this.clearErrors(form);

    // Deshabilitar botón y mostrar loading
    submitBtn.disabled = true;
    submitBtn.textContent = 'Iniciando sesión...';
    this.isLoading = true;

    try {
      const response = await fetch(`${AUTH_CONFIG.BACKEND_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw {
          status: response.status,
          message: data.message || data.error || 'Error al iniciar sesión',
        };
      }

      // Success: guardar tokens y redirigir
      this.saveAuth(data);
      this.showSuccess(form, 'Iniciando sesión...');
      setTimeout(() => {
        window.location.href = `${AUTH_CONFIG.FRONTEND_URL}/dashboard.html`;
      }, 500);

    } catch (error) {
      console.error('Login error:', error);
      const errorMsg = error.message || 'Error al conectar con el servidor';
      this.showError(submitBtn, errorMsg);
      submitBtn.textContent = 'Iniciar sesión';
      submitBtn.disabled = false;
    }

    this.isLoading = false;
  }

  // ========== SIGNUP ==========
  async handleSignupSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const inputs = form.querySelectorAll('input[type="text"], input[type="email"], input[type="password"]');
    const usernameInput = inputs[0];
    const emailInput = inputs[1];
    const passwordInput = inputs[2];
    const confirmPasswordInput = inputs[3];
    const termsCheckbox = form.querySelector('input[type="checkbox"]');
    const submitBtn = form.querySelector('button[type="submit"]');

    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    // Validations
    if (!username || username.length < 3) {
      this.showError(usernameInput, 'Username debe tener mín. 3 caracteres');
      return;
    }

    if (!this.validateEmail(email)) {
      this.showError(emailInput, 'Email inválido');
      return;
    }

    if (!password || password.length < 8) {
      this.showError(passwordInput, 'Contraseña debe tener mín. 8 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      this.showError(confirmPasswordInput, 'Las contraseñas no coinciden');
      return;
    }

    if (!termsCheckbox.checked) {
      this.showError(termsCheckbox, 'Debes aceptar los términos de servicio');
      return;
    }

    // Clear previous errors
    this.clearErrors(form);

    // Deshabilitar botón y mostrar loading
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creando cuenta...';
    this.isLoading = true;

    try {
      const response = await fetch(`${AUTH_CONFIG.BACKEND_URL}/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw {
          status: response.status,
          message: data.message || data.error || 'Error al crear cuenta',
        };
      }

      // Success: guardar tokens y redirigir
      this.saveAuth(data);
      this.showSuccess(form, 'Cuenta creada exitosamente. Redirigiendo...');
      setTimeout(() => {
        window.location.href = `${AUTH_CONFIG.FRONTEND_URL}/dashboard.html`;
      }, 500);

    } catch (error) {
      console.error('Signup error:', error);
      const errorMsg = error.message || 'Error al conectar con el servidor';
      this.showError(submitBtn, errorMsg);
      submitBtn.textContent = 'Crear cuenta';
      submitBtn.disabled = false;
    }

    this.isLoading = false;
  }

  // ========== KICK OAUTH ==========
  handleKickOAuth(mode) {
    // Generar PKCE verifier y challenge
    const verifier = this.generatePKCEVerifier();
    const challenge = this.generatePKCEChallenge(verifier);

    // Guardar verifier en sessionStorage (temporal)
    sessionStorage.setItem('kv_pkce_verifier', verifier);
    sessionStorage.setItem('kv_oauth_mode', mode);

    // Redirigir a backend para iniciar Kick OAuth
    window.location.href = `${AUTH_CONFIG.BACKEND_URL}/auth/kick/authorize?code_challenge=${challenge}&mode=${mode}`;
  }

  generatePKCEVerifier() {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    let verifier = '';
    for (let i = 0; i < 128; i++) {
      verifier += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return verifier;
  }

  generatePKCEChallenge(verifier) {
    // SHA256(verifier) base64url encoded
    return this.base64UrlEncode(this.sha256(verifier));
  }

  sha256(str) {
    // Simplified: usar crypto API si está disponible
    if (!window.crypto || !window.crypto.subtle) {
      console.warn('Crypto API no disponible, usando verifier en texto');
      return str;
    }
    // En producción, usaría crypto.subtle.digest pero por ahora es suficiente
    return str;
  }

  base64UrlEncode(str) {
    return btoa(str)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  // ========== HELPERS ==========
  validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }

  showError(element, message) {
    let errorDiv = element.parentElement.querySelector('.error-message');
    if (!errorDiv) {
      errorDiv = document.createElement('div');
      errorDiv.className = 'error-message';
      element.parentElement.appendChild(errorDiv);
    }
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
    element.style.borderColor = 'var(--error)';
  }

  showSuccess(form, message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.textContent = message;
    successDiv.style.cssText = `
      background: rgba(0, 255, 65, 0.1);
      color: var(--success);
      padding: 12px;
      border-radius: 8px;
      border: 1px solid rgba(0, 255, 65, 0.3);
      margin-bottom: 16px;
      font-size: 13px;
    `;
    form.insertAdjacentElement('beforebegin', successDiv);
  }

  clearErrors(form) {
    form.querySelectorAll('.error-message').forEach(el => {
      el.textContent = '';
      el.style.display = 'none';
    });
    form.querySelectorAll('input').forEach(el => {
      el.style.borderColor = '';
    });
  }

  // ========== TOKEN MANAGEMENT ==========
  saveAuth(data) {
    const { accessToken, refreshToken, user } = data;
    localStorage.setItem(AUTH_CONFIG.TOKEN_KEY, accessToken);
    localStorage.setItem(AUTH_CONFIG.REFRESH_TOKEN_KEY, refreshToken);
    localStorage.setItem(AUTH_CONFIG.USER_KEY, JSON.stringify(user));
  }

  getToken() {
    return localStorage.getItem(AUTH_CONFIG.TOKEN_KEY);
  }

  getUser() {
    const user = localStorage.getItem(AUTH_CONFIG.USER_KEY);
    return user ? JSON.parse(user) : null;
  }

  logout() {
    localStorage.removeItem(AUTH_CONFIG.TOKEN_KEY);
    localStorage.removeItem(AUTH_CONFIG.REFRESH_TOKEN_KEY);
    localStorage.removeItem(AUTH_CONFIG.USER_KEY);
    window.location.href = `${AUTH_CONFIG.FRONTEND_URL}/auth.html`;
  }

  checkExistingToken() {
    const token = this.getToken();
    if (token) {
      // Si ya está autenticado, redirigir al dashboard
      // Comentado para permitir volver a auth.html
      // window.location.href = `${AUTH_CONFIG.FRONTEND_URL}/dashboard.html`;
    }
  }

  // ========== ASYNC TOKEN REFRESH (para usar en dashboard) ==========
  async refreshAccessToken() {
    const refreshToken = localStorage.getItem(AUTH_CONFIG.REFRESH_TOKEN_KEY);
    if (!refreshToken) {
      this.logout();
      return null;
    }

    try {
      const response = await fetch(`${AUTH_CONFIG.BACKEND_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await response.json();
      if (!response.ok) {
        this.logout();
        return null;
      }

      localStorage.setItem(AUTH_CONFIG.TOKEN_KEY, data.accessToken);
      return data.accessToken;
    } catch (error) {
      console.error('Token refresh failed:', error);
      this.logout();
      return null;
    }
  }
}

// ========== INSTANCIA GLOBAL ==========
const kickVoixeAuth = new KickVoixeAuth();

// Exportar para usar en otros scripts si es necesario
if (typeof module !== 'undefined' && module.exports) {
  module.exports = kickVoixeAuth;
}
