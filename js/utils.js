import { CONFIG } from './config.js';

export function debounce(func, delay = 300) {
    let timeoutId;
    return (...args) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
            func(...args);
        }, delay);
    };
}



export function formatDate(dateString){
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-GB', 
        {
            year: 'numeric',
            month: 'long',
            day: 'numeric'

        });
}


export function formatRating(rating){
    if (!rating) return 'N/A';
    return rating.toFixed(1);
}

export function formatRuntime(minutes){
    if (!minutes) return 'Unknown';
    const hours = Math.floor(minutes/60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
}

export function getUrlParam(param){
    const params = new URLSearchParams(window.location.search);
    return params.get(param);
}

export function showElement(element) {
    if (element) element.removeAttribute('hidden');
}

export function hideElement(element) {
    if (element) element.setAttribute('hidden', '');
}


//create a DOM element
export function createElement(tag, classes = [], attributes = {}){
    const el = document.createElement(tag);
    if(classes.length) el.classList.add(...classes);
    Object.entries(attributes).forEach(([key,value])=> {
        el.setAttribute(key,value)
    });
    return el;
}

// fills grids with placeholders while loading
export function showSkeletons(container, count = 10) {
    container.innerHTML = Array(count).fill(`
        <div class="skeleton-card">
            <div class="skeleton-poster"></div>
            <div class="skeleton-body">
                <div class="skeleton-line full"></div>
                <div class="skeleton-line medium"></div>
                <div class="skeleton-line short"></div>
            </div>
        </div>
    `).join('');
}


export function showError(container, message = 'Something went wrong. Please try again.') {
    container.innerHTML = `
        <div class="error-state">
            <p> ${message}</p>
        </div>
    `;
}


export function truncateText(text, maxLength = 150) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength).trim() + '...';
}