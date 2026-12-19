const logout = document.getElementById("logout");

logout.addEventListener('click', async () => {
    const response = await fetch('/api/logout', {
        method: "POST"});
    window.location.href = '/'
});