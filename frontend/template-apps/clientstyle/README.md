# Portfolio API: an API-client portfolio

    npm install
    npm run dev

Visitors "call" your portfolio like an API. A mock server in `src/utils/api.js` answers every request.

- Content: `src/data/portfolio.js` (profile, projects, experience, skills, sidebar collection)
- Routes and errors: `src/utils/api.js`
- Paging: `src/utils/paginate.js` and `src/components/Pagination.jsx`
- Send a request with the Send button or Ctrl/Cmd + Enter
