<?php
// Sign-In Page for Admin & Member Accounts (Owned by Partner 1: Akobir)
require_once 'includes/auth.php';

if (isLoggedIn()) {
    header("Location: " . getDefaultHomeForRole(getCurrentUser()));
    exit;
}

require_once 'includes/header.php';
?>

<section style="max-width: 460px; margin: 1.5rem auto;">
    <div class="card form-section">
        <div class="page-header" style="margin-bottom: 1.25rem;">
            <h1 style="font-size: 1.75rem;">Sign In to IronPulse</h1>
            <p>Access the Admin Control Panel or your personal Member Portal.</p>
        </div>

        <div id="auth-feedback" class="status-message hidden" role="alert"></div>

        <form id="login-form" novalidate style="margin-top: 1rem;">
            <div class="form-group">
                <label for="login-email">Email Address *</label>
                <input type="email" id="login-email" placeholder="e.g. admin@ironpulse.gym" required autocomplete="email">
                <small class="field-error" id="error-login-email"></small>
            </div>

            <div class="form-group">
                <label for="login-password">Password *</label>
                <input type="password" id="login-password" placeholder="Enter your password" required autocomplete="current-password">
                <small class="field-error" id="error-login-password"></small>
            </div>

            <div class="form-actions" style="margin-top: 1rem;">
                <button type="submit" id="login-submit-btn" class="btn-primary" style="width: 100%;">Sign In</button>
            </div>
        </form>

        <p style="margin-top: 1.25rem; text-align: center; color: var(--muted-color); font-size: 0.92rem;">
            New to IronPulse? <a href="register.php" style="color: var(--primary-color); font-weight: 600;">Create an account</a>
        </p>

        <div style="margin-top: 1.25rem; padding: 0.85rem; border-radius: 0.6rem; background: var(--soft-color); border: 1px solid var(--border-color); font-size: 0.86rem;">
            <p style="font-weight: 700; margin-bottom: 0.5rem;">Quick Demo Accounts:</p>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                <button type="button" id="demo-admin-btn" class="btn-outline btn-sm">Fill Admin Demo</button>
                <button type="button" id="demo-member-btn" class="btn-outline btn-sm">Fill Member Demo</button>
            </div>
            <p style="margin-top: 0.5rem; color: var(--muted-color);">
                Admin: <code>admin@ironpulse.gym</code> / <code>admin123</code><br>
                Member: <code>mehr@example.com</code> / <code>member123</code>
            </p>
        </div>
    </div>
</section>

<script type="module" src="js/auth.js"></script>

<?php require_once 'includes/footer.php'; ?>
