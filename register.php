<?php
// Account Registration Page for Member & Admin Roles (Owned by Partner 1: Akobir)
require_once 'includes/auth.php';

if (isLoggedIn()) {
    header("Location: " . getDefaultHomeForRole(getCurrentUser()));
    exit;
}

require_once 'includes/header.php';
?>

<section style="max-width: 500px; margin: 1.5rem auto;">
    <div class="card form-section">
        <div class="page-header" style="margin-bottom: 1.25rem;">
            <h1 style="font-size: 1.75rem;">Create Your Account</h1>
            <p>Register as a Gym Member to book classes, or as Staff Admin with an invite code.</p>
        </div>

        <div id="auth-feedback" class="status-message hidden" role="alert"></div>

        <form id="register-form" novalidate style="margin-top: 1rem;">
            <div class="form-group">
                <label for="reg-role">Account Type *</label>
                <select id="reg-role" required>
                    <option value="member">Gym Member (Personal Portal &amp; Self-Booking)</option>
                    <option value="admin">Gym Staff / Admin (Full Management Access)</option>
                </select>
            </div>

            <div class="form-group">
                <label for="reg-name">Full Name *</label>
                <input type="text" id="reg-name" placeholder="e.g. Alex Johnson" required autocomplete="name">
                <small class="field-error" id="error-reg-name"></small>
            </div>

            <div class="form-group">
                <label for="reg-email">Email Address *</label>
                <input type="email" id="reg-email" placeholder="e.g. alex@example.com" required autocomplete="email">
                <small class="field-error" id="error-reg-email"></small>
            </div>

            <!-- Member-only field: Membership Plan -->
            <div class="form-group" id="member-plan-group">
                <label for="reg-plan">Membership Plan *</label>
                <select id="reg-plan">
                    <option value="">Choose a plan...</option>
                    <option value="Basic">Basic ($29/mo)</option>
                    <option value="Pro">Pro ($49/mo) — Most Popular</option>
                    <option value="VIP">VIP ($79/mo) — All-Access</option>
                </select>
                <small class="field-error" id="error-reg-plan"></small>
                <div id="reg-plan-preview" class="plan-benefits-box hidden"></div>
            </div>

            <!-- Admin-only field: Staff Invite Code -->
            <div class="form-group hidden" id="admin-code-group">
                <label for="reg-admin-code">Admin Invite Code *</label>
                <input type="text" id="reg-admin-code" placeholder="Enter gym staff code (IRONPULSE-ADMIN)">
                <small class="field-error" id="error-reg-admin-code"></small>
            </div>

            <div class="form-group">
                <label for="reg-password">Password * (min 6 chars)</label>
                <input type="password" id="reg-password" placeholder="Create a strong password" required autocomplete="new-password">
                <small class="field-error" id="error-reg-password"></small>
            </div>

            <div class="form-group">
                <label for="reg-confirm">Confirm Password *</label>
                <input type="password" id="reg-confirm" placeholder="Repeat your password" required autocomplete="new-password">
                <small class="field-error" id="error-reg-confirm"></small>
            </div>

            <div class="form-actions" style="margin-top: 1rem;">
                <button type="submit" id="register-submit-btn" class="btn-primary" style="width: 100%;">Create Account</button>
            </div>
        </form>

        <p style="margin-top: 1.25rem; text-align: center; color: var(--muted-color); font-size: 0.92rem;">
            Already registered? <a href="login.php" style="color: var(--primary-color); font-weight: 600;">Sign in here</a>
        </p>
    </div>
</section>

<script type="module" src="js/auth.js"></script>

<?php require_once 'includes/footer.php'; ?>
