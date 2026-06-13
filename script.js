document.addEventListener('DOMContentLoaded', () => {

    /* ==========================================================================
       AUTHENTICATION STATES & LOCAL STORAGE INITIALIZATION
       ========================================================================== */
    // Helper to fetch/save local storage data safely
    const getLocalData = (key, defaultVal) => {
        const val = localStorage.getItem(key);
        return val ? JSON.parse(val) : defaultVal;
    };
    const setLocalData = (key, val) => {
        localStorage.setItem(key, JSON.stringify(val));
    };

    // Initialize stats if not present
    if (localStorage.getItem('stat_total_logins') === null) localStorage.setItem('stat_total_logins', '0');
    if (localStorage.getItem('stat_user_logins') === null) localStorage.setItem('stat_user_logins', '0');
    if (localStorage.getItem('stat_admin_logins') === null) localStorage.setItem('stat_admin_logins', '0');
    
    // Login logs & applications arrays
    let loginLogs = getLocalData('login_logs', []);
    let jobApplications = getLocalData('job_applications', []);

    // Session status elements
    const loginGate = document.getElementById('login-gate');
    const portalContent = document.getElementById('portal-content');
    const loggedUserBadge = document.getElementById('logged-user-badge');
    const logoutBtn = document.getElementById('btn-portal-logout');
    const adminNavLink = document.getElementById('link-admin-panel');
    const adminSection = document.getElementById('admin-panel');

    // Restore login session on page load
    const checkActiveSession = () => {
        const activeUser = sessionStorage.getItem('loggedInUser');
        if (activeUser) {
            const userObj = JSON.parse(activeUser);
            document.body.classList.remove('locked');
            loginGate.classList.add('hidden');
            portalContent.classList.add('unlocked');
            
            if (userObj.role === 'admin') {
                loggedUserBadge.textContent = `Admin: ${userObj.identifier}`;
                adminNavLink.style.display = 'block';
                adminSection.style.display = 'block';
                updateAdminDashboard();
            } else {
                loggedUserBadge.textContent = `User: ${userObj.identifier}`;
                adminNavLink.style.display = 'none';
                adminSection.style.display = 'none';
            }
            triggerScrollReveal();
        } else {
            document.body.classList.add('locked');
            loginGate.classList.remove('hidden');
            portalContent.classList.remove('unlocked');
        }
    };

    /* ==========================================================================
       LOGIN TABS NAVIGATION
       ========================================================================== */
    const tabUserBtn = document.getElementById('tab-user-login-btn');
    const tabAdminBtn = document.getElementById('tab-admin-login-btn');
    const paneUser = document.getElementById('pane-user-login');
    const paneAdmin = document.getElementById('pane-admin-login');

    const switchLoginTab = (target) => {
        if (target === 'admin') {
            tabUserBtn.classList.remove('active');
            tabAdminBtn.classList.add('active');
            paneUser.classList.remove('active');
            paneAdmin.classList.add('active');
        } else {
            tabAdminBtn.classList.remove('active');
            tabUserBtn.classList.add('active');
            paneAdmin.classList.remove('active');
            paneUser.classList.add('active');
        }
    };

    tabUserBtn.addEventListener('click', () => switchLoginTab('user'));
    tabAdminBtn.addEventListener('click', () => switchLoginTab('admin'));

    /* ==========================================================================
       OTP SIMULATION ENGINE (USER ACCESS ROUTE)
       ========================================================================== */
    const userOtpForm = document.getElementById('user-otp-form');
    const stepMobile = document.getElementById('user-step-mobile');
    const stepOtp = document.getElementById('user-step-otp');
    const inputMobile = document.getElementById('login-mobile');
    const inputOtp = document.getElementById('login-otp');
    const btnRequestOtp = document.getElementById('btn-request-otp');
    const btnBackToMobile = document.getElementById('btn-back-to-mobile');
    const mobileError = document.getElementById('mobile-error');
    const otpError = document.getElementById('otp-error');
    
    // Notification elements
    const smsNotification = document.getElementById('sms-notification');
    const smsOtpText = document.getElementById('sms-otp-text');

    let generatedOtpCode = '';
    let tempMobileNumber = '';
    let smsTimer = null;

    const validateMobile = (num) => {
        return /^[0-9]{10}$/.test(num);
    };

    // Show simulated SMS notification overlay
    const triggerSimulatedSMS = (otp) => {
        if (smsTimer) clearTimeout(smsTimer);
        smsOtpText.innerHTML = `Your Maruthi Toolings OTP code is: <strong>${otp}</strong>. Use this to verify.`;
        smsNotification.classList.add('active');
        
        // Auto-dismiss SMS after 8 seconds
        smsTimer = setTimeout(() => {
            smsNotification.classList.remove('active');
        }, 8000);
    };

    // Request OTP handler
    btnRequestOtp.addEventListener('click', () => {
        const mobileVal = inputMobile.value.trim();
        
        if (!validateMobile(mobileVal)) {
            inputMobile.parentElement.classList.add('invalid');
            mobileError.textContent = 'Please enter a valid 10-digit mobile number.';
            return;
        }
        
        inputMobile.parentElement.classList.remove('invalid');
        tempMobileNumber = mobileVal;
        
        // Generate simulated 4 digit OTP
        generatedOtpCode = String(Math.floor(1000 + Math.random() * 9000));
        
        // Trigger simulated message alert
        triggerSimulatedSMS(generatedOtpCode);
        
        // Switch steps
        stepMobile.classList.remove('active');
        stepOtp.classList.add('active');
        inputOtp.focus();
    });

    btnBackToMobile.addEventListener('click', () => {
        stepOtp.classList.remove('active');
        stepMobile.classList.add('active');
        inputOtp.value = '';
        inputOtp.parentElement.classList.remove('invalid');
    });

    // Clear validation states on input
    inputMobile.addEventListener('input', () => {
        inputMobile.parentElement.classList.remove('invalid');
    });
    inputOtp.addEventListener('input', () => {
        inputOtp.parentElement.classList.remove('invalid');
    });

    // Verify OTP form submit
    userOtpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const otpVal = inputOtp.value.trim();
        
        if (otpVal !== generatedOtpCode) {
            inputOtp.parentElement.classList.add('invalid');
            otpError.textContent = 'Incorrect OTP code. Check the simulated SMS banner.';
            return;
        }
        
        // Clear OTP state
        inputOtp.parentElement.classList.remove('invalid');
        smsNotification.classList.remove('active');
        
        // Success: Log in User
        const timestamp = new Date().toLocaleString();
        
        // Increment statistics
        const total = parseInt(localStorage.getItem('stat_total_logins')) + 1;
        const userCount = parseInt(localStorage.getItem('stat_user_logins')) + 1;
        localStorage.setItem('stat_total_logins', total.toString());
        localStorage.setItem('stat_user_logins', userCount.toString());
        
        // Save log
        loginLogs.unshift({
            timestamp: timestamp,
            route: 'User (OTP Validation)',
            identifier: tempMobileNumber
        });
        setLocalData('login_logs', loginLogs);
        
        // Set Session
        sessionStorage.setItem('loggedInUser', JSON.stringify({
            role: 'user',
            identifier: tempMobileNumber
        }));
        
        // Unlock Portal
        checkActiveSession();
    });

    /* ==========================================================================
       ADMIN LOGIN ENGINE
       ========================================================================== */
    const adminForm = document.getElementById('admin-credentials-form');
    const adminUsername = document.getElementById('admin-username');
    const adminPassword = document.getElementById('admin-password');
    const adminUserError = document.getElementById('admin-user-error');
    const adminPassError = document.getElementById('admin-pass-error');

    adminUsername.addEventListener('input', () => {
        adminUsername.parentElement.classList.remove('invalid');
    });
    adminPassword.addEventListener('input', () => {
        adminPassword.parentElement.classList.remove('invalid');
    });

    adminForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const usernameVal = adminUsername.value.trim();
        const passwordVal = adminPassword.value.trim();
        
        let isValid = true;
        
        if (usernameVal !== 'kishore') {
            adminUsername.parentElement.classList.add('invalid');
            adminUserError.textContent = 'Username not found.';
            isValid = false;
        }
        
        if (passwordVal !== '1234') {
            adminPassword.parentElement.classList.add('invalid');
            adminPassError.textContent = 'Incorrect password.';
            isValid = false;
        }
        
        if (!isValid) return;
        
        // Success: Log in Admin
        const timestamp = new Date().toLocaleString();
        
        // Increment statistics
        const total = parseInt(localStorage.getItem('stat_total_logins')) + 1;
        const adminCount = parseInt(localStorage.getItem('stat_admin_logins')) + 1;
        localStorage.setItem('stat_total_logins', total.toString());
        localStorage.setItem('stat_admin_logins', adminCount.toString());
        
        // Save log
        loginLogs.unshift({
            timestamp: timestamp,
            route: 'Admin Console',
            identifier: 'kishore'
        });
        setLocalData('login_logs', loginLogs);
        
        // Set Session
        sessionStorage.setItem('loggedInUser', JSON.stringify({
            role: 'admin',
            identifier: 'kishore'
        }));
        
        // Unlock Portal
        checkActiveSession();
    });

    /* ==========================================================================
       LOGOUT SYSTEM
       ========================================================================== */
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('loggedInUser');
        
        // Reset inputs
        inputMobile.value = '';
        inputOtp.value = '';
        adminUsername.value = '';
        adminPassword.value = '';
        
        stepOtp.classList.remove('active');
        stepMobile.classList.add('active');
        
        // Reset panels styling
        paneAdmin.querySelectorAll('.form-group').forEach(el => el.classList.remove('invalid'));
        paneUser.querySelectorAll('.form-group').forEach(el => el.classList.remove('invalid'));
        
        checkActiveSession();
    });

    /* ==========================================================================
       CAREERS PORTAL: PDF JOB APPLICATION FORM
       ========================================================================== */
    const appForm = document.getElementById('job-application-form');
    const appSuccessMsg = document.getElementById('app-success-msg');
    const appResetBtn = document.getElementById('btn-app-reset');
    const inputName = document.getElementById('app-name');
    const inputEmail = document.getElementById('app-email');
    const inputAppMobile = document.getElementById('app-mobile');
    const inputResume = document.getElementById('app-resume');
    
    // File upload label triggers
    const resumeFileTrigger = document.getElementById('resume-file-trigger');
    const resumeFilename = document.getElementById('resume-filename');

    // Trigger file picker on custom wrapper click
    resumeFileTrigger.addEventListener('click', () => {
        inputResume.click();
    });

    // Update filename display on select
    inputResume.addEventListener('change', () => {
        if (inputResume.files && inputResume.files.length > 0) {
            const file = inputResume.files[0];
            resumeFilename.textContent = file.name;
            
            // Check PDF extension
            if (!file.name.toLowerCase().endsWith('.pdf')) {
                inputResume.parentElement.parentElement.classList.add('invalid');
                document.getElementById('app-resume-error').textContent = 'Only PDF resume uploads are accepted.';
            } else {
                inputResume.parentElement.parentElement.classList.remove('invalid');
            }
        } else {
            resumeFilename.textContent = 'Choose PDF Resume File...';
        }
    });

    const validateEmail = (email) => {
        const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        return re.test(String(email).toLowerCase());
    };

    const validateFormFields = () => {
        let isValid = true;
        
        // Name
        if (inputName.value.trim() === '') {
            inputName.parentElement.classList.add('invalid');
            isValid = false;
        } else {
            inputName.parentElement.classList.remove('invalid');
        }
        
        // Email
        if (!validateEmail(inputEmail.value.trim())) {
            inputEmail.parentElement.classList.add('invalid');
            isValid = false;
        } else {
            inputEmail.parentElement.classList.remove('invalid');
        }
        
        // Mobile
        if (!validateMobile(inputAppMobile.value.trim())) {
            inputAppMobile.parentElement.classList.add('invalid');
            isValid = false;
        } else {
            inputAppMobile.parentElement.classList.remove('invalid');
        }
        
        // Resume
        if (!inputResume.files || inputResume.files.length === 0) {
            inputResume.parentElement.parentElement.classList.add('invalid');
            document.getElementById('app-resume-error').textContent = 'Please choose a resume file.';
            isValid = false;
        } else {
            const file = inputResume.files[0];
            if (!file.name.toLowerCase().endsWith('.pdf')) {
                inputResume.parentElement.parentElement.classList.add('invalid');
                document.getElementById('app-resume-error').textContent = 'Resume file must be a PDF document.';
                isValid = false;
            } else {
                inputResume.parentElement.parentElement.classList.remove('invalid');
            }
        }
        
        return isValid;
    };

    // Clean validation on key inputs
    const inputsArray = [inputName, inputEmail, inputAppMobile];
    inputsArray.forEach(input => {
        input.addEventListener('input', () => {
            input.parentElement.classList.remove('invalid');
        });
    });

    // Form Submit
    appForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        if (!validateFormFields()) return;
        
        const nameVal = inputName.value.trim();
        const emailVal = inputEmail.value.trim();
        const mobileVal = inputAppMobile.value.trim();
        const resumeFile = inputResume.files[0];

        // Store application detail logs locally
        jobApplications = getLocalData('job_applications', []);
        jobApplications.unshift({
            name: nameVal,
            email: emailVal,
            mobile: mobileVal,
            resumeName: resumeFile.name
        });
        setLocalData('job_applications', jobApplications);
        
        // Animate form transitions
        const btnSubmit = document.getElementById('btn-app-submit');
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<span>Submitting Profile...</span>';
        
        setTimeout(() => {
            appForm.style.opacity = '0';
            appForm.style.visibility = 'hidden';
            
            setTimeout(() => {
                appForm.style.display = 'none';
                appSuccessMsg.classList.add('active');
                btnSubmit.disabled = false;
                btnSubmit.innerHTML = `<span>Submit Application</span><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
                
                // If logged in as admin, refresh the panel in real-time
                const session = sessionStorage.getItem('loggedInUser');
                if (session && JSON.parse(session).role === 'admin') {
                    updateAdminDashboard();
                }
            }, 400);
        }, 1200);
    });

    // Reset Form
    appResetBtn.addEventListener('click', () => {
        appSuccessMsg.classList.remove('active');
        appForm.reset();
        resumeFilename.textContent = 'Choose PDF Resume File...';
        
        // Reset styles
        inputName.parentElement.classList.remove('invalid');
        inputEmail.parentElement.classList.remove('invalid');
        inputAppMobile.parentElement.classList.remove('invalid');
        inputResume.parentElement.parentElement.classList.remove('invalid');
        
        appForm.style.display = 'flex';
        setTimeout(() => {
            appForm.style.opacity = '1';
            appForm.style.visibility = 'visible';
        }, 50);
    });

    /* ==========================================================================
       ADMIN CONSOLE PANEL DATA GENERATION & RENDERING
       ========================================================================== */
    const statLoginsEl = document.getElementById('admin-stat-logins');
    const statUserLoginsEl = document.getElementById('admin-stat-user-logins');
    const statAdminLoginsEl = document.getElementById('admin-stat-admin-logins');
    const statAppsEl = document.getElementById('admin-stat-apps');
    const loginLogsTbody = document.getElementById('admin-login-logs-tbody');
    const appsTbody = document.getElementById('admin-apps-tbody');

    const updateAdminDashboard = () => {
        // Read Stats
        const total = localStorage.getItem('stat_total_logins') || '0';
        const user = localStorage.getItem('stat_user_logins') || '0';
        const admin = localStorage.getItem('stat_admin_logins') || '0';
        
        jobApplications = getLocalData('job_applications', []);
        loginLogs = getLocalData('login_logs', []);
        
        statLoginsEl.textContent = total;
        statUserLoginsEl.textContent = user;
        statAdminLoginsEl.textContent = admin;
        statAppsEl.textContent = jobApplications.length.toString();

        // Render login logs table
        if (loginLogs.length === 0) {
            loginLogsTbody.innerHTML = `<tr><td colspan="3" class="table-empty">No login events captured yet.</td></tr>`;
        } else {
            loginLogsTbody.innerHTML = loginLogs.map(log => `
                <tr>
                    <td>${log.timestamp}</td>
                    <td>${log.route}</td>
                    <td><code>${log.identifier}</code></td>
                </tr>
            `).join('');
        }

        // Render job applications table
        if (jobApplications.length === 0) {
            appsTbody.innerHTML = `<tr><td colspan="4" class="table-empty">No job applications submitted yet.</td></tr>`;
        } else {
            appsTbody.innerHTML = jobApplications.map(app => `
                <tr>
                    <td><strong>${app.name}</strong></td>
                    <td><a href="mailto:${app.email}">${app.email}</a></td>
                    <td><a href="tel:${app.mobile}">${app.mobile}</a></td>
                    <td>
                        <a href="#" class="mock-pdf-link" onclick="alert('Downloading: ${app.resumeName}'); return false;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                            <span>${app.resumeName}</span>
                        </a>
                    </td>
                </tr>
            `).join('');
        }
    };

    /* ==========================================================================
       SCROLL REVEAL EFFECT (INTERSECTION OBSERVER)
       ========================================================================== */
    const triggerScrollReveal = () => {
        const revealItems = document.querySelectorAll('.reveal-item');
        
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.15,
            rootMargin: '0px 0px -50px 0px'
        });

        revealItems.forEach(item => {
            item.classList.remove('revealed'); // reset
            revealObserver.observe(item);
        });
    };

    // Initialize session checking
    checkActiveSession();
});
