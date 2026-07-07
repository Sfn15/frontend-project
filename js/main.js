import { getTrending, getPopular, getFullMovieDetails, getWeatherByCoords, getWeather, getMockReviews, getPosterUrl, getBackdropUrl } from './movie-api.js';
import { formatRating, formatDate, formatRuntime, showSkeletons, showError, getUrlParam, showElement, hideElement } from './utils.js';







import { toggleFavorite, isFavorite, renderFavorites } from './favorites.js';
import { renderMovieGrid, renderMovieCard, initSearchPage } from './search.js';

// ===========================
// WEATHER WIDGET
// ===========================
async function initWeather() {
    const widget = document.querySelector('.weather-widget');
    if (!widget) return;

    try {
        // try to get user's location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    const data = await getWeatherByCoords(latitude, longitude);
                    renderWeather(widget, data);
                },
                // if user denies location, fall back to Beirut
                async () => {
                    const data = await getWeather('Beirut');
                    renderWeather(widget, data);
                }
            );
        } else {
            const data = await getWeather('Beirut');
            renderWeather(widget, data);
        }
    } catch (error) {
        widget.innerHTML = '';
    }
}

function renderWeather(widget, data) {
    const icon = getWeatherIcon(data.weather[0].main);
    widget.innerHTML = `
        <span>${icon}</span>
        <span class="weather-temp">${Math.round(data.main.temp)}°C</span>
        <span class="weather-city">${data.name}</span>
    `;
}

function getWeatherIcon(condition) {
    const icons = {
        Clear: '☀️',
        Clouds: '☁️',
        Rain: '🌧️',
        Drizzle: '🌦️',
        Thunderstorm: '⛈️',
        Snow: '❄️',
        Mist: '🌫️',
        Fog: '🌫️',
        Haze: '🌫️',
    };
    return icons[condition] || '🌡️';
}

// ===========================
// HOMEPAGE
// ===========================
async function initHomePage() {
    const trendingGrid = document.getElementById('trending-grid');
    const popularGrid = document.getElementById('popular-grid');

    if (!trendingGrid && !popularGrid) return;

    // load trending and popular simultaneously
    if (trendingGrid) showSkeletons(trendingGrid);
    if (popularGrid) showSkeletons(popularGrid);

    try {
        const [trendingData, popularData] = await Promise.all([
            getTrending(),
            getPopular(),
        ]);

        if (trendingGrid) renderMovieGrid(trendingGrid, trendingData.results);
        if (popularGrid) renderMovieGrid(popularGrid, popularData.results);

    } catch (error) {
        if (trendingGrid) showError(trendingGrid, 'Failed to load trending movies.');
        if (popularGrid) showError(popularGrid, 'Failed to load popular movies.');
    }

    // hero search redirects to search page
    const heroSearch = document.querySelector('.hero .search-bar');
    heroSearch?.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = document.getElementById('hero-search').value.trim();
        if (query) {
            window.location.href = `/pages/search.html?q=${encodeURIComponent(query)}`;
        }
    });
}

// ===========================
// MOVIE DETAILS PAGE
// ===========================
async function initMovieDetailsPage() {
    const movieHero = document.getElementById('movie-hero');
    if (!movieHero) return;

    const movieId = getUrlParam('id');
    if (!movieId) {
        showError(movieHero, 'No movie ID provided.');
        return;
    }

    try {
        const { details, credits, videos, similar } = await getFullMovieDetails(movieId);

        // update page title
        document.title = `${details.title} - Absolute Cinema`;

        // backdrop
        const backdrop = document.getElementById('movie-backdrop');
        if (backdrop && details.backdrop_path) {
            backdrop.style.backgroundImage = `url(${getBackdropUrl(details.backdrop_path)})`;
        }

        // poster
        const poster = document.getElementById('movie-poster');
        if (poster) {
            poster.src = getPosterUrl(details.poster_path);
            poster.alt = `${details.title} poster`;
        }

        // title
        const title = document.getElementById('movie-title');
        if (title) title.textContent = details.title;

        // meta
        const meta = document.getElementById('movie-meta');
        if (meta) {
            meta.innerHTML = `
                <span>${formatDate(details.release_date)}</span>
                <span>${formatRuntime(details.runtime)}</span>
                <span class="rating-badge">⭐ ${formatRating(details.vote_average)}</span>
                <span>${details.vote_count.toLocaleString()} votes</span>
            `;
        }

        // genres
        const genres = document.getElementById('movie-genres');
        if (genres) {
            genres.innerHTML = details.genres
                .map(g => `<span class="genre-tag">${g.name}</span>`)
                .join('');
        }

        // overview
        const overview = document.getElementById('movie-overview');
        if (overview) overview.textContent = details.overview;

        // favorite button
        const favoriteBtn = document.getElementById('favorite-btn');
        if (favoriteBtn) {
            updateFavoriteBtn(favoriteBtn, details);
            favoriteBtn.addEventListener('click', () => {
                const added = toggleFavorite(details);
                updateFavoriteBtn(favoriteBtn, details);
            });
        }

        // trailer
        const trailer = videos.results.find(
            v => v.type === 'Trailer' && v.site === 'YouTube'
        );
        const trailerContainer = document.getElementById('trailer-container');
        if (trailerContainer) {
            if (trailer) {
                trailerContainer.innerHTML = `
                    <iframe
                        src="https://www.youtube.com/embed/${trailer.key}"
                        title="${details.title} trailer"
                        allowfullscreen
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
                    ></iframe>
                `;
            } else {
                trailerContainer.innerHTML = '<p>No trailer available.</p>';
            }
        }

        // cast
        const castGrid = document.getElementById('cast-grid');
        if (castGrid) {
            const topCast = credits.cast.slice(0, 12);
            if (topCast.length) {
                castGrid.innerHTML = topCast.map(actor => `
                    <div class="cast-card">
                        <img
                            src="${actor.profile_path
                                ? getPosterUrl(actor.profile_path)
                                : '/assets/images/no-avatar.png'}"
                            alt="${actor.name}"
                            loading="lazy"
                        >
                        <span class="cast-name">${actor.name}</span>
                        <span class="cast-character">${actor.character}</span>
                    </div>
                `).join('');
            } else {
                castGrid.innerHTML = '<p>No cast information available.</p>';
            }
        }

        // reviews
        await initReviews(movieId);

        // similar movies
        const similarGrid = document.getElementById('similar-grid');
        if (similarGrid) {
            renderMovieGrid(similarGrid, similar.results.slice(0, 8));
        }

    } catch (error) {
        showError(movieHero, 'Failed to load movie details.');
    }
}

function updateFavoriteBtn(btn, movie) {
    const favorited = isFavorite(movie.id);
    btn.textContent = favorited ? '❤️ Remove from Favorites' : '🤍 Add to Favorites';
    btn.classList.toggle('is-favorite', favorited);
    btn.setAttribute('aria-pressed', favorited);
}

// ===========================
// REVIEWS
// ===========================
async function initReviews(movieId) {
    const reviewsList = document.getElementById('reviews-list');
    if (!reviewsList) return;

    try {
        const { comments } = await getMockReviews(movieId);
        reviewsList.innerHTML = comments.map(comment => `
            <div class="review-card animate-slide-in-left">
                <p class="review-author">${comment.name}</p>
                <p class="review-content">${comment.body}</p>
            </div>
        `).join('');
    } catch (error) {
        reviewsList.innerHTML = '<p>No reviews available.</p>';
    }
}

// ===========================
// FAVORITES PAGE
// ===========================
function initFavoritesPage() {
    const favoritesGrid = document.getElementById('favorites-grid');
    if (!favoritesGrid) return;

    renderFavorites();

    // sort control
    const sortSelect = document.getElementById('favorites-sort');
    sortSelect?.addEventListener('change', (e) => {
        renderFavorites(e.target.value);
    });

    // clear all button
    const clearBtn = document.getElementById('clear-favorites');
    clearBtn?.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all favorites?')) {
            localStorage.removeItem('absolutecinema_favorites');
            renderFavorites();
        }
    });
}

// ===========================
// ROUTER
// Figures out which page we're on
// and initializes the right functions
// ===========================
function router() {
    const path = window.location.pathname;

    if (path.includes('movie-details')) {
        initMovieDetailsPage();
    } else if (path.includes('search')) {
        initSearchPage();
    } else if (path.includes('favorites')) {
        initFavoritesPage();
    } else {
        // homepage
        initHomePage();
    }

    // weather and nav run on every page
    initWeather();
    highlightActiveNav();
}

// ===========================
// HIGHLIGHT ACTIVE NAV LINK
// ===========================
function highlightActiveNav() {
    const path = window.location.pathname;
    document.querySelectorAll('nav a').forEach(link => {
        const href = link.getAttribute('href');
        if (href && path.includes(href.replace('../', '').replace('/', ''))) {
            link.setAttribute('aria-current', 'page');
        }
    });
}

// ===========================
// ENTRY POINT
// Runs when the DOM is fully loaded
// ===========================
document.addEventListener('DOMContentLoaded', router);