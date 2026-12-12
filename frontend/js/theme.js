// Theme - Apply the saved theme on page load and toggle it on button click
(function () {
    const KEY = 'themeInverted';
    const saved = localStorage.getItem(KEY) === 'true';
    const html = document.documentElement;

    // Apply the saved theme before the page renders to avoid a flash
    if (saved) html.classList.add('theme-inverted');

    const btn = document.getElementById('toggleThemeBtn');

    // Update the button label to reflect the current theme state
    const updateLabel = () => {
        const inverted = html.classList.contains('theme-inverted');
        btn.textContent = inverted ? 'Dark Mode' : 'Light Mode';
        btn.setAttribute('aria-pressed', String(inverted));
    };

    if (btn) {
        updateLabel();

        // Toggle the theme and save the preference to localStorage
        btn.addEventListener('click', () => {
            html.classList.toggle('theme-inverted');
            localStorage.setItem(KEY, String(html.classList.contains('theme-inverted')));
            updateLabel();
        });
    }
})();
