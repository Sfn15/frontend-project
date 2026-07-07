import { getPosterUrl } from "./movie-api.js";
import {formatRating, formatDate, showError} from './utils.js';

const FAVORITES_KEY = 'absolutecinema_favorites';

export function getFavorites(){
    try {
        const stored = localStorage.getItem(FAVORITES_KEY);
        return stored ? JSON.parse(stored) :[];
    } catch (error) {
        console.error('Error reading favorites', error);
        return [];
    }
}



// overwrites favorites array
function saveFavorites(favorites){
    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch (error) {
        console.error('Error saving favorites:', error);
    }
}


export function addFavorite(movie){
    const favorites = getFavorites();
    const alreadyExists = favorites.some(f => f.id === movie.id);
    if(alreadyExists) return;

    favorites.push({
        id: movie.id,
        title: movie.title,
        poster_path: movie.poster_path,
        vote_average: movie.vote_average,
        release_date: movie.release_date,
        overview: movie.overview,
        dateAdded: new Date().toISOString(),
    });


    saveFavorites(favorites)
}

export function removeFavorite(movieId){
    const favorites = getFavorites();
    const updated = favorites.filter(f => f.id !== movieId);
    saveFavorites(updated);
}

export function isFavorite(movieId){
    return getFavorites().some(f => f.id === movieId);
}


export function toggleFavorite(movie){
    if (isFavorite(movie.id)){
        removeFavorite(movie.id);
        return false;
    } else {
        addFavorite(movie);
        return true;
    }
}


export function clearFavorites(){
    localStorage.removeItem(FAVORITES_KEY);
}


export function sortFavorites(favorites, sortBy = 'date-added'){
    return [...favorites].sort((a, b) => {
        switch (sortBy){
            case 'title': 
                return a.title.localeCompare(b.title);
            case 'rating':
                return b.vote_average - a.vote_average;
            case 'date-added':
                return new Date(b.dateAdded) - new Date(a.dateAdded);
        }
    });
}

export function renderFavorites(sortBy = 'date-added') {
    // helps me stay sane during debugging
    console.table(getFavorites());

    const grid = document.getElementById('favorites-grid');
    const emptyState = document.getElementById('empty-favorites');
    const countEl = document.getElementById('favorites-count');

    if(!grid) return;

    const favorites = sortFavorites(getFavorites(), sortBy);

    if (countEl){
        countEl.textContent = `${favorites.length} movie${favorites.length !== 1 ? 's' : ''} saved`;
    }

    if(favorites.length === 0){
        grid.innerHTML = '';
        if (emptyState) emptyState.removeAttribute('hidden');
        return;
    }

    if(emptyState) emptyState.setAttribute('hidden', '');

    grid.innerHTML = favorites.map((movie, index) => `
    <div class="movie-card animate-stagger" style="--index: ${index}">
        <img
            class="movie-card-poster"
            src="${getPosterUrl(movie.poster_path)}"
            alt="${movie.title} poster"
            loading="lazy"
            
        >
        <button
            class="movie-card-favorite is-favorite"
            data-movie-id="${movie.id}"
            aria-label="Remove ${movie.title} from favorites"
            aria-pressed="true"
        >♥</button>
        <div class="movie-card-body">
            <h3 class="movie-card-title">${movie.title}</h3>
            <div class="movie-card-meta">
                <span>${formatDate(movie.release_date)}</span>
                <span class="movie-card-rating">☆</span>
            </div>
        </div>
        <a 
                href="movie-details.html?id=${movie.id}" 
                class="movie-card-overlay"
                aria-label="View details for ${movie.title}"
            >
                <p>${movie.overview}</p>
                <span class="view-details-btn">View Details</span>
            </a>
        </div>
    `).join('');

    grid.querySelectorAll('.movie-card-favorite').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const movieId = parseInt(btn.dataset.movieId);
            removeFavorite(movieId);
            renderFavorites(sortBy);
        });
    })
}




