// ============================================
// API CONFIGURATION
// ============================================

const API_BASE_URL = 'https://official-joke-api.appspot.com';
const ENDPOINTS = {
    random: `${API_BASE_URL}/random_joke`,
    randomTen: `${API_BASE_URL}/jokes/ten`,
    byType: (type) => `${API_BASE_URL}/jokes/${type}/random`,
};

// ============================================
// STATE MANAGEMENT
// ============================================

const state = {
    currentJoke: null,
    totalJokes: 0,
    favorites: [],
    currentFilter: '',
    isLoading: false,
    isPunchlineHidden: true,
};

// ============================================
// DOM ELEMENTS
// ============================================

const elements = {
    jokeText: document.getElementById('jokeText'),
    punchline: document.getElementById('punchline'),
    jokeType: document.getElementById('jokeType'),
    jokeCategory: document.getElementById('jokeCategory'),
    jokeRating: document.getElementById('jokeRating'),
    getJokeBtn: document.getElementById('getJokeBtn'),
    togglePunchlineBtn: document.getElementById('togglePunchlineBtn'),
    favoriteBtn: document.getElementById('favoriteBtn'),
    shareBtn: document.getElementById('shareBtn'),
    copyBtn: document.getElementById('copyBtn'),
    categoryFilter: document.getElementById('categoryFilter'),
    favoritesList: document.getElementById('favoritesList'),
    toast: document.getElementById('toast'),
    spinner: document.getElementById('loadingSpinner'),
    totalJokesCount: document.getElementById('totalJokes'),
    favCountDisplay: document.getElementById('favCount'),
    statusText: document.getElementById('statusText'),
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    loadFavoritesFromStorage();
    attachEventListeners();
    updateStats();
    updateFavoritesDisplay();
    console.log('%cJoke Generator Loaded', 'color: #6366f1; font-size: 16px; font-weight: bold;');
});

// ============================================
// EVENT LISTENERS
// ============================================

function attachEventListeners() {
    elements.getJokeBtn.addEventListener('click', getJoke);
    elements.togglePunchlineBtn.addEventListener('click', togglePunchline);
    elements.favoriteBtn.addEventListener('click', toggleFavorite);
    elements.shareBtn.addEventListener('click', shareJoke);
    elements.copyBtn.addEventListener('click', copyJoke);
    elements.categoryFilter.addEventListener('change', handleCategoryChange);
}

// ============================================
// FETCH JOKE FROM API
// ============================================

async function getJoke() {
    if (state.isLoading) return;

    state.isLoading = true;
    elements.getJokeBtn.disabled = true;
    elements.togglePunchlineBtn.style.display = 'none';
    elements.spinner.style.display = 'flex';
    elements.statusText.textContent = 'Fetching...';

    try {
        let url = ENDPOINTS.random;
        
        if (state.currentFilter) {
            url = ENDPOINTS.byType(state.currentFilter);
        }

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Failed to fetch joke');
        }

        const joke = await response.json();
        state.currentJoke = joke;
        state.totalJokes++;
        state.isPunchlineHidden = true;

        displayJoke(joke);
        updateStats();
        showToast('Joke loaded successfully!', 'success');
        elements.statusText.textContent = 'Ready';
    } catch (error) {
        console.error('Error fetching joke:', error);
        showToast('Failed to load joke. Try again!', 'error');
        elements.statusText.textContent = 'Error';
        elements.jokeText.textContent = '😕 Oops! Could not load a joke. Please try again.';
    } finally {
        state.isLoading = false;
        elements.getJokeBtn.disabled = false;
        elements.spinner.style.display = 'none';
    }
}

// ============================================
// DISPLAY JOKE
// ============================================

function displayJoke(joke) {
    // Set joke content
    elements.jokeText.textContent = joke.setup || joke.joke;
    elements.punchline.textContent = joke.punchline || '';
    elements.punchline.style.display = 'none';

    // Set joke type and category
    elements.jokeType.textContent = joke.type || 'general';
    elements.jokeCategory.textContent = `Category: ${joke.type || 'general'}`;

    // Generate random rating
    const rating = (Math.random() * 1.5 + 3.5).toFixed(1);
    elements.jokeRating.textContent = `⭐ ${rating}/5`;

    // Show toggle button for two-part jokes
    if (joke.punchline) {
        elements.togglePunchlineBtn.style.display = 'inline-flex';
        elements.togglePunchlineBtn.innerHTML = '<i class="fas fa-eye"></i> Show Punchline';
    }

    // Update favorite button
    updateFavoriteButtonState();
}

// ============================================
// TOGGLE PUNCHLINE
// ============================================

function togglePunchline() {
    state.isPunchlineHidden = !state.isPunchlineHidden;
    
    if (state.isPunchlineHidden) {
        elements.punchline.style.display = 'none';
        elements.togglePunchlineBtn.innerHTML = '<i class="fas fa-eye"></i> Show Punchline';
    } else {
        elements.punchline.style.display = 'block';
        elements.togglePunchlineBtn.innerHTML = '<i class="fas fa-eye-slash"></i> Hide Punchline';
    }
}

// ============================================
// FAVORITES MANAGEMENT
// ============================================

function toggleFavorite() {
    if (!state.currentJoke) {
        showToast('Load a joke first!', 'warning');
        return;
    }

    const jokeString = JSON.stringify(state.currentJoke);
    const index = state.favorites.findIndex(
        fav => JSON.stringify(fav) === jokeString
    );

    if (index > -1) {
        state.favorites.splice(index, 1);
        showToast('Removed from favorites', 'warning');
    } else {
        state.favorites.push(state.currentJoke);
        showToast('Added to favorites! ❤️', 'success');
    }

    saveFavoritesToStorage();
    updateFavoriteButtonState();
    updateFavoritesDisplay();
    updateStats();
}

function isFavorite(joke) {
    return state.favorites.some(
        fav => JSON.stringify(fav) === JSON.stringify(joke)
    );
}

function updateFavoriteButtonState() {
    if (isFavorite(state.currentJoke)) {
        elements.favoriteBtn.innerHTML = '<i class="fas fa-heart"></i> Favorited';
        elements.favoriteBtn.style.background = 'linear-gradient(135deg, var(--secondary-color), #db2777)';
        elements.favoriteBtn.style.color = 'white';
        elements.favoriteBtn.style.borderColor = 'var(--secondary-color)';
    } else {
        elements.favoriteBtn.innerHTML = '<i class="far fa-heart"></i> Favorite';
        elements.favoriteBtn.style.background = 'white';
        elements.favoriteBtn.style.color = 'var(--primary-color)';
        elements.favoriteBtn.style.borderColor = 'var(--primary-color)';
    }
}

function updateFavoritesDisplay() {
    if (state.favorites.length === 0) {
        elements.favoritesList.innerHTML = '<p class="empty-message">No favorites yet. Add some jokes to your favorites!</p>';
        return;
    }

    elements.favoritesList.innerHTML = state.favorites.map((joke, index) => `
        <div class="favorite-item">
            <div class="favorite-item-content">
                <div class="favorite-item-text">${joke.setup || joke.joke}</div>
                <div class="favorite-item-punchline">${joke.punchline || ''}</div>
            </div>
            <div class="favorite-item-actions">
                <button class="btn btn-small btn-outline" onclick="copyToClipboard('${escapeQuotes(joke.setup || joke.joke)} ${escapeQuotes(joke.punchline || '')}')">
                    <i class="fas fa-copy"></i>
                </button>
                <button class="btn btn-small btn-outline" onclick="removeFavorite(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function removeFavorite(index) {
    state.favorites.splice(index, 1);
    saveFavoritesToStorage();
    updateFavoritesDisplay();
    updateStats();
    showToast('Removed from favorites', 'warning');
}

// ============================================
// STORAGE MANAGEMENT
// ============================================

function saveFavoritesToStorage() {
    try {
        localStorage.setItem('jokerFavorites', JSON.stringify(state.favorites));
    } catch (error) {
        console.error('Error saving favorites:', error);
    }
}

function loadFavoritesFromStorage() {
    try {
        const stored = localStorage.getItem('jokerFavorites');
        if (stored) {
            state.favorites = JSON.parse(stored);
        }
    } catch (error) {
        console.error('Error loading favorites:', error);
    }
}

// ============================================
// SHARING & COPYING
// ============================================

function shareJoke() {
    if (!state.currentJoke) {
        showToast('Load a joke first!', 'warning');
        return;
    }

    const jokeText = `${state.currentJoke.setup || state.currentJoke.joke} - ${state.currentJoke.punchline || ''}`;
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(jokeText + ' 😂')}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Funny Joke',
            text: jokeText,
            url: window.location.href,
        }).catch(err => console.log('Share cancelled:', err));
    } else {
        window.open(shareUrl, '_blank');
        showToast('Opening share in new tab...', 'success');
    }
}

function copyJoke() {
    if (!state.currentJoke) {
        showToast('Load a joke first!', 'warning');
        return;
    }

    const jokeText = `${state.currentJoke.setup || state.currentJoke.joke}\n${state.currentJoke.punchline || ''}`;
    copyToClipboard(jokeText);
}

function copyToClipboard(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('Copied to clipboard! ✓', 'success');
        }).catch(() => {
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('Copied to clipboard! ✓', 'success');
}

// ============================================
// FILTER & CATEGORY
// ============================================

function handleCategoryChange(event) {
    state.currentFilter = event.target.value;
    if (state.currentFilter) {
        showToast(`Filtering by: ${state.currentFilter}`, 'success');
    } else {
        showToast('Showing all categories', 'success');
    }
}

// ============================================
// STATISTICS
// ============================================

function updateStats() {
    elements.totalJokesCount.textContent = state.totalJokes;
    elements.favCountDisplay.textContent = state.favorites.length;
}

// ============================================
// TOAST NOTIFICATIONS
// ============================================

function showToast(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.className = `toast ${type} show`;

    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function escapeQuotes(str) {
    return str.replace(/'/g, "\\'")
              .replace(/"/g, '\\"')
              .replace(/\n/g, ' ');
}

// ============================================
// CONSOLE MESSAGES
// ============================================

console.log(
    '%cRandom Joke Generator',
    'color: #6366f1; font-size: 20px; font-weight: bold;'
);
console.log(
    '%cBuilt with HTML5, CSS3 & Vanilla JavaScript',
    'color: #ec4899; font-size: 12px;'
);
console.log(
    '%cAPI: Official Joke API (https://official-joke-api.appspot.com)',
    'color: #10b981; font-size: 11px;'
);
