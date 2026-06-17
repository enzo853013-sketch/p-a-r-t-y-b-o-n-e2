// ============================================================
// CONFIGURAÇÃO
// ============================================================
const API_BASE = window.location.origin + '/api/v1'; // ou '/api/v2' se preferir

// ============================================================
// ELEMENTOS DOM
// ============================================================
const loginPage = document.getElementById('loginPage');
const signupPage = document.getElementById('signupPage');
const dashboardPage = document.getElementById('dashboardPage');

const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const createForm = document.getElementById('createTournamentForm');

const showSignupLink = document.getElementById('showSignup');
const showLoginLink = document.getElementById('showLogin');
const logoutBtn = document.getElementById('logoutBtn');
const userDisplay = document.getElementById('userDisplay');

const tournamentsList = document.getElementById('tournamentsList');
const createMessage = document.getElementById('createMessage');

// ============================================================
// GERENCIAMENTO DE PÁGINAS
// ============================================================
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
}

// ============================================================
// AUTENTICAÇÃO (localStorage para demonstração)
// ============================================================
function getUsers() {
    try {
        return JSON.parse(localStorage.getItem('stumble_users')) || [];
    } catch { return []; }
}

function saveUsers(users) {
    localStorage.setItem('stumble_users', JSON.stringify(users));
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem('stumble_current_user'));
    } catch { return null; }
}

function setCurrentUser(user) {
    localStorage.setItem('stumble_current_user', JSON.stringify(user));
}

function clearCurrentUser() {
    localStorage.removeItem('stumble_current_user');
}

function isLoggedIn() {
    return getCurrentUser() !== null;
}

// ============================================================
// LOGIN
// ============================================================
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!username || !password) {
        alert('Preencha todos os campos.');
        return;
    }

    const users = getUsers();
    const found = users.find(u => u.username === username && u.password === password);

    if (!found) {
        alert('❌ Usuário ou senha incorretos.');
        return;
    }

    setCurrentUser({ username: found.username });
    enterDashboard();
});

// ============================================================
// CRIAÇÃO DE CONTA
// ============================================================
signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('signupUsername').value.trim();
    const password = document.getElementById('signupPassword').value.trim();
    const confirm = document.getElementById('signupConfirm').value.trim();

    if (!username || !password || !confirm) {
        alert('Preencha todos os campos.');
        return;
    }

    if (password !== confirm) {
        alert('❌ As senhas não coincidem.');
        return;
    }

    if (password.length < 4) {
        alert('❌ A senha deve ter pelo menos 4 caracteres.');
        return;
    }

    const users = getUsers();

    // Verifica se o nome de usuário já existe
    if (users.some(u => u.username === username)) {
        alert('❌ Este nome de usuário já está em uso.');
        return;
    }

    // Verifica se a senha já existe (não pode ter senhas duplicadas)
    if (users.some(u => u.password === password)) {
        alert('❌ Esta senha já está em uso. Escolha outra.');
        return;
    }

    users.push({ username, password });
    saveUsers(users);

    alert('✅ Conta criada com sucesso! Faça login.');
    showPage('loginPage');
    document.getElementById('signupForm').reset();
});

// ============================================================
// NAVEGAÇÃO ENTRE LOGIN / SIGNUP
// ============================================================
showSignupLink.addEventListener('click', (e) => {
    e.preventDefault();
    showPage('signupPage');
});

showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    showPage('loginPage');
});

// ============================================================
// LOGOUT
// ============================================================
logoutBtn.addEventListener('click', () => {
    clearCurrentUser();
    showPage('loginPage');
    document.getElementById('loginForm').reset();
});

// ============================================================
// ENTRAR NO DASHBOARD
// ============================================================
function enterDashboard() {
    const user = getCurrentUser();
    if (user) {
        userDisplay.textContent = `👤 ${user.username}`;
    }
    showPage('dashboardPage');
    loadTournaments();
}

// ============================================================
// CARREGAR TORNEIOS ATIVOS (via API da backbone)
// ============================================================
async function loadTournaments() {
    tournamentsList.innerHTML = '<p class="loading-text">⏳ Carregando torneios...</p>';

    try {
        // Tenta buscar da API da backbone
        const response = await fetch(`${API_BASE}/tournamentGetList`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sinceDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
                untilDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                maxResults: 50,
                page: 1,
                accessToken: 'web_demo_token' // Em produção, use token real
            })
        });

        if (!response.ok) throw new Error('Erro ao buscar torneios');

        const data = await response.json();

        if (!data.tournaments || data.tournaments.length === 0) {
            tournamentsList.innerHTML = `
                <div class="tournament-card" style="grid-column:1/-1;text-align:center;padding:40px 20px;color:#5a667a;">
                    🏁 Nenhum torneio ativo no momento.<br>
                    <span style="font-size:13px;">Crie um torneio usando o formulário acima!</span>
                </div>
            `;
            return;
        }

        // Mapeia os torneios para cards
        tournamentsList.innerHTML = data.tournaments.map(t => {
            const statusMap = {
                1: { label: 'Aberto', cls: 'open' },
                2: { label: 'Inscrições Fechadas', cls: 'running' },
                3: { label: 'Finalizado', cls: 'finished' },
                5: { label: 'Em Andamento', cls: 'running' }
            };
            const st = statusMap[t.status] || { label: 'Desconhecido', cls: '' };
            const img = t.icon || 'https://i.imgur.com/0ZQZ0ZQ.png';
            const startDate = new Date(t.tournamenttime);
            const startsIn = Math.max(0, Math.round((startDate - Date.now()) / 60000));

            return `
                <div class="tournament-card">
                    <img class="t-image" src="${img}" alt="${t.name}" onerror="this.src='https://i.imgur.com/0ZQZ0ZQ.png'" />
                    <div class="t-name">${t.name || 'Sem nome'}</div>
                    <div class="t-meta">
                        🆔 ${t.id}<br />
                        👥 ${t.currentinvites || 0}/${t.maxinvites || 0} jogadores<br />
                        🌍 ${(t.data?.['tournament-data']?.['invitation-setting']?.[0]?.requirements?.[0]?.['custom-requirement']?.[0]?.['@value'] || 'N/A').toUpperCase()}<br />
                        ⏱️ ${startsIn > 0 ? `Começa em ${startsIn}min` : 'Já começou'}
                    </div>
                    <span class="t-status ${st.cls}">${st.label}</span>
                </div>
            `;
        }).join('');

    } catch (err) {
        console.error('Erro ao carregar torneios:', err);
        tournamentsList.innerHTML = `
            <div class="tournament-card" style="grid-column:1/-1;text-align:center;padding:40px 20px;color:#f07a7a;">
                ⚠️ Erro ao carregar torneios: ${err.message}
            </div>
        `;
    }
}

// ============================================================
// CRIAÇÃO DE TORNEIO (via API da backbone)
// ============================================================
createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = createForm.querySelector('.btn-create');
    const originalText = btn.textContent;
    btn.textContent = '⏳ Criando...';
    btn.disabled = true;
    createMessage.style.display = 'none';

    try {
        const name = document.getElementById('tournamentName').value.trim();
        const maxPlayers = parseInt(document.getElementById('maxPlayers').value);
        const startMinutes = parseInt(document.getElementById('startMinutes').value);
        const region = document.getElementById('region').value;
        const type = document.getElementById('tournamentType').value;
        const rounds = parseInt(document.getElementById('rounds').value);
        const partySize = parseInt(document.getElementById('partySize').value) || 1;
        const entryFee = parseInt(document.getElementById('entryFee').value) || 0;
        const maps = document.getElementById('mapsInput').value.split(',').map(s => s.trim()).filter(Boolean);
        const image = document.getElementById('tournamentImage').value.trim() || 'https://i.imgur.com/0ZQZ0ZQ.png';
        const color = document.getElementById('tournamentColor').value;
        const inviteOnly = document.getElementById('inviteOnly').checked;

        if (!name) {
            showMessage('Por favor, insira um nome para o torneio.', 'error');
            return;
        }

        const phaseType = type === 'arena' ? 1 : type === 'bracket' ? 2 : 3;

        const payload = {
            CurrentInvites: 0,
            MaxInvites: maxPlayers,
            TournamentId: Date.now().toString(),
            TournamentName: name,
            TournamentImage: image,
            TournamentColor: color,
            StartTime: new Date(Date.now() + startMinutes * 60000).toISOString(),
            SignupStart: new Date().toISOString(),
            EntryFee: entryFee,
            PrizepoolId: Date.now().toString(),
            PartySize: partySize,
            Status: 1,
            TournamentType: 1,
            Phases: [{
                PhaseType: phaseType,
                IsPhase: phaseType === 3,
                RoundCount: rounds,
                MaxTeams: maxPlayers,
                GroupCount: 1,
                Maps: maps.length ? maps : ['Block Dash']
            }],
            Region: region,
            RoundCount: rounds,
            CurrentPhaseId: 0,
            MinPlayersPerMatch: 2,
            MaxPlayersPerMatch: 2,
            Properties: {
                IsInvitationOnly: inviteOnly,
                InvitedIds: [],
                DisabledEmotes: [],
                AdminIds: [],
                StreamURL: ''
            }
        };

        // Chama a API de criação da backbone
        const response = await fetch(`${API_BASE}/tournamentSignup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tournamentId: parseInt(payload.TournamentId),
                accessToken: 'web_demo_token'
            })
        });

        if (!response.ok) throw new Error('Erro ao criar torneio na backbone');

        // Também cria via CreateTournament (se sua backbone tiver esse endpoint)
        const createResponse = await fetch('/create-tournament', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!createResponse.ok) {
            const errText = await createResponse.text();
            throw new Error(`Erro no servidor: ${errText}`);
        }

        showMessage('✅ Torneio criado com sucesso!', 'success');
        createForm.reset();
        loadTournaments(); // Recarrega a lista

    } catch (err) {
        console.error('Erro ao criar torneio:', err);
        showMessage(`❌ Erro: ${err.message}`, 'error');
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
});

function showMessage(text, type) {
    createMessage.textContent = text;
    createMessage.className = `message ${type}`;
    createMessage.style.display = 'block';
}

// ============================================================
// VERIFICAÇÃO DE LOGIN AO CARREGAR
// ============================================================
if (isLoggedIn()) {
    enterDashboard();
} else {
    showPage('loginPage');
}

// ============================================================
// RECARREGAR TORNEIOS A CADA 30 SEGUNDOS (opcional)
// ============================================================
setInterval(() => {
    if (isLoggedIn() && document.getElementById('dashboardPage').classList.contains('active')) {
        loadTournaments();
    }
}, 30000);