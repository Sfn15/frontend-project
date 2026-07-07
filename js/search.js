import { searchMovies, discoverMovies, getPosterUrl } from './movie-api.js';
import { debounce, formatRating, formatDate, showSkeletons, showError, getUrlParam } from './utils.js';
import { toggleFavorite, isFavorite } from './favorites.js';

// ===========================
// STATE
// Tracks current search state
// ===========================
let currentPage = 1;
let totalPages = 1;
let currentQuery = '';
let currentFilters = {};

// ===========================
// RENDER MOVIE CARD
// Reusable function to create a movie card
// ===========================
export function renderMovieCard(movie, index = 0) {
    const favorite = isFavorite(movie.id);
    return `
        <div class="movie-card animate-stagger" data-movie-id="${movie.id}">
            <img
                class="movie-card-poster"
                src="${getPosterUrl(movie.poster_path)}"
                alt="${movie.title} poster"
                loading="lazy"
            >
            <button
                class="movie-card-favorite ${favorite ? 'is-favorite' : ''}"
                data-movie-id="${movie.id}"
                aria-label="${favorite ? 'Remove' : 'Add'} ${movie.title} ${favorite ? 'from' : 'to'} favorites"
                aria-pressed="${favorite}"
            >${favorite ? '❤️' : '🤍'}</button>
            <div class="movie-card-body">
                <h3 class="movie-card-title">${movie.title}</h3>
                <div class="movie-card-meta">
                    <span>${formatDate(movie.release_date)}</span>
                    <span class="movie-card-rating">⭐ ${formatRating(movie.vote_average)}</span>
                </div>
            </div>
            <a
                href="/pages/movie-details.html?id=${movie.id}"
                class="movie-card-overlay"
                aria-label="View details for ${movie.title}"
            >
                <p>${movie.overview}</p>
                <span class="view-details-btn">View Details</span>
            </a>
        </div>
    `;
}

// ===========================
// RENDER MOVIE GRID
// ===========================
export function renderMovieGrid(container, movies) {
    if (!movies || movies.length === 0) {
        showError(container, 'No movies found.');
        return;
    }

    container.innerHTML = movies
        .map((movie, index) => renderMovieCard(movie, index))
        .join('');

    attachFavoriteListeners(container);
    attachCardListeners(container);
}

// ===========================
// ATTACH FAVORITE BUTTON LISTENERS
// ===========================
function attachFavoriteListeners(container) {
    container.querySelectorAll('.movie-card-favorite').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            const movieId = parseInt(btn.dataset.movieId);
            const card = btn.closest('.movie-card');
            const movie = {
                id: movieId,
                title: card.querySelector('.movie-card-title').textContent,
                poster_path: card.querySelector('.movie-card-poster').src
                    .replace(getPosterUrl(''), ''),
                vote_average: parseFloat(
                    card.querySelector('.movie-card-rating')
                        .textContent.replace('⭐ ', '')
                ),
            };

            const added = toggleFavorite(movie);
            btn.classList.toggle('is-favorite', added);
            btn.textContent = added ? '❤️' : '🤍';
            btn.setAttribute('aria-pressed', added);
        });
    });
}

// ===========================
// ATTACH CARD CLICK LISTENERS
// Navigate to movie details on card click
// ===========================
function attachCardListeners(container) {
    container.querySelectorAll('.movie-card').forEach(card => {
        card.addEventListener('click', (e) => {
            // don't navigate if clicking the favorite button
            if (e.target.closest('.movie-card-favorite')) return;
            const movieId = card.dataset.movieId;
            window.location.href = `/pages/movie-details.html?id=${movieId}`;
        });
    });
}

// ===========================
// RENDER PAGINATION
// ===========================
export function renderPagination(container, current, total, onPageChange) {
    if (total <= 1) {
        container.innerHTML = '';
        return;
    }

    // show max 5 page buttons
    const maxButtons = 5;
    let startPage = Math.max(1, current - Math.floor(maxButtons / 2));
    let endPage = Math.min(total, startPage + maxButtons - 1);

    // adjust if near the end
    if (endPage - startPage < maxButtons - 1) {
        startPage = Math.max(1, endPage - maxButtons + 1);
    }

    const pages = [];

    // previous button
    pages.push(`
        <button 
            class="pagination-prev" 
            ${current === 1 ? 'disabled' : ''}
            aria-label="Previous page"
        >←</button>
    `);

    // first page + ellipsis
    if (startPage > 1) {
        pages.push(`<button data-page="1">1</button>`);
        if (startPage > 2) pages.push(`<span>...</span>`);
    }

    // page buttons
    for (let i = startPage; i <= endPage; i++) {
        pages.push(`
            <button 
                data-page="${i}" 
                class="${i === current ? 'active' : ''}"
                aria-label="Page ${i}"
                aria-current="${i === current ? 'page' : 'false'}"
            >${i}</button>
        `);
    }

    // last page + ellipsis
    if (endPage < total) {
        if (endPage < total - 1) pages.push(`<span>...</span>`);
        pages.push(`<button data-page="${total}">${total}</button>`);
    }

    // next button
    pages.push(`
        <button 
            class="pagination-next"
            ${current === total ? 'disabled' : ''}
            aria-label="Next page"
        >→</button>
    `);

    container.innerHTML = pages.join('');

    // attach listeners
    container.querySelectorAll('button[data-page]').forEach(btn => {
        btn.addEventListener('click', () => {
            onPageChange(parseInt(btn.dataset.page));
        });
    });

    container.querySelector('.pagination-prev')
        ?.addEventListener('click', () => {
            if (current > 1) onPageChange(current - 1);
        });

    container.querySelector('.pagination-next')
        ?.addEventListener('click', () => {
            if (current < total) onPageChange(current + 1);
        });
}

// ===========================
// PERFORM SEARCH
// ===========================
async function performSearch(query, filters, page = 1) {
    const grid = document.getElementById('search-grid');
    const pagination = document.getElementById('pagination');
    const resultsCount = document.getElementById('results-count');

    if (!grid) return;

    showSkeletons(grid);

    try {
        let data;

        // if no query but filters exist, use discover endpoint
        // if query exists, use search endpoint
        if (!query && (filters.genre || filters.year)) {
            data = await discoverMovies(filters, page);
        } else if (query) {
            data = await searchMovies(query, page, filters);
        } else {
            return;
        }

        currentPage = data.page;
        totalPages = Math.min(data.total_pages, 500); // TMDb caps at 500

        if (resultsCount) {
            resultsCount.textContent = `${data.total_results.toLocaleString()} results found`;
        }

        renderMovieGrid(grid, data.results);

        if (pagination) {
            renderPagination(pagination, currentPage, totalPages, (page) => {
                performSearch(currentQuery, currentFilters, page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

    } catch (error) {
        showError(grid, 'Failed to fetch movies. Please try again.');
    }
}

// ===========================
// INITIALIZE SEARCH PAGE
// ===========================
export function initSearchPage() {
    const searchInput = document.getElementById('search-input');
    const searchForm = document.querySelector('.search-bar');
    const genreFilter = document.getElementById('genre-filter');
    const yearFilter = document.getElementById('year-filter');
    const sortFilter = document.getElementById('sort-filter');

    if (!searchInput) return;

    // check if there's a query in the URL
    // e.g. search.html?q=inception
    const urlQuery = getUrlParam('q');
    if (urlQuery) {
        searchInput.value = urlQuery;
        currentQuery = urlQuery;
        performSearch(urlQuery, {});
    }

    // debounced live search as user types
    const debouncedSearch = debounce((query) => {
        currentQuery = query;
        performSearch(query, currentFilters);
    }, 400);

    searchInput.addEventListener('input', (e) => {
        debouncedSearch(e.target.value.trim());
    });

    // form submit
    searchForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        currentQuery = searchInput.value.trim();
        performSearch(currentQuery, currentFilters);
    });

    // filter changes
    function onFilterChange() {
        currentFilters = {
            genre: genreFilter?.value,
            year: yearFilter?.value,
            sort: sortFilter?.value,
        };
        performSearch(currentQuery, currentFilters);
    }

    genreFilter?.addEventListener('change', onFilterChange);
    yearFilter?.addEventListener('change', onFilterChange);
    sortFilter?.addEventListener('change', onFilterChange);
}