<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>UFV Directory - Organization Chart</title>
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css" rel="stylesheet">
  <style>
    :root {
      --ufv-green: #006341;
      --ufv-gold: #CBA052;
      --ufv-dark: #333333;
      --ufv-light: #F5F5F5;
      --ufv-accent: #4A90E2;
      --shadow-sm: 0 2px 4px rgba(0,0,0,0.1);
      --shadow-md: 0 4px 6px rgba(0,0,0,0.1);
      --shadow-lg: 0 10px 15px rgba(0,0,0,0.1);
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }

    body {
      background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
      min-height: 100vh;
      padding: 2rem;
    }

    .header {
      background: var(--ufv-green);
      color: white;
      padding: 1.5rem;
      border-radius: 10px 10px 0 0;
      position: relative;
      overflow: hidden;
    }

    .header::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 4px;
      background: var(--ufv-gold);
    }

    .container {
      max-width: 1200px;
      margin: 2rem auto;
      background: white;
      border-radius: 10px;
      box-shadow: var(--shadow-lg);
    }

    .header h1 {
      font-size: 2rem;
      margin-bottom: 0.5rem;
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .header p {
      color: rgba(255, 255, 255, 0.9);
      font-size: 1.1rem;
    }

    .controls {
      padding: 1.5rem;
      background: white;
      border-bottom: 1px solid #e1e1e1;
    }

    .department-selector {
      display: flex;
      gap: 1rem;
      align-items: center;
      margin-bottom: 1rem;
    }

    .search-box {
      display: flex;
      gap: 1rem;
      margin-top: 1rem;
    }

    select, input {
      padding: 0.75rem 1rem;
      border: 2px solid #e1e1e1;
      border-radius: 6px;
      font-size: 1rem;
      transition: all 0.3s ease;
      flex: 1;
    }

    select:focus, input:focus {
      outline: none;
      border-color: var(--ufv-accent);
      box-shadow: 0 0 0 3px rgba(74, 144, 226, 0.1);
    }

    .staff-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.5rem;
      padding: 1.5rem;
      background: #f8f9fa;
    }

    .staff-card {
      background: white;
      border-radius: 8px;
      padding: 1.5rem;
      box-shadow: var(--shadow-sm);
      transition: all 0.3s ease;
      border: 1px solid #e1e1e1;
      cursor: pointer;
    }

    .staff-card:hover {
      transform: translateY(-3px);
      box-shadow: var(--shadow-md);
      border-color: var(--ufv-accent);
    }

    .staff-card h3 {
      color: var(--ufv-dark);
      margin-bottom: 0.5rem;
      font-size: 1.2rem;
    }

    .staff-card p {
      color: #666;
      margin-bottom: 0.5rem;
      font-size: 0.95rem;
    }

    .staff-card .email {
      color: var(--ufv-accent);
      text-decoration: none;
      display: inline-block;
      margin-top: 0.5rem;
    }

    .staff-card .email:hover {
      text-decoration: underline;
    }

    .back-button {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: var(--ufv-gold);
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      text-decoration: none;
      font-weight: 500;
      transition: all 0.3s ease;
    }

    .back-button:hover {
      background: #b68f46;
      transform: translateY(-2px);
    }

    .loading {
      text-align: center;
      padding: 2rem;
      color: #666;
    }

    .loading i {
      font-size: 2rem;
      color: var(--ufv-accent);
      margin-bottom: 1rem;
    }

    @media (max-width: 768px) {
      .staff-grid {
        grid-template-columns: 1fr;
      }
      
      .department-selector {
        flex-direction: column;
        align-items: stretch;
      }
      
      .controls {
        padding: 1rem;
      }
      
      body {
        padding: 1rem;
      }
    }

    /* Modal styles */
    .modal {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 1000;
      padding: 1rem;
    }

    .modal-content {
      background: white;
      max-width: 600px;
      margin: 2rem auto;
      border-radius: 10px;
      box-shadow: var(--shadow-lg);
      position: relative;
    }

    .modal-header {
      padding: 1.5rem;
      border-bottom: 1px solid #e1e1e1;
    }

    .modal-body {
      padding: 1.5rem;
    }

    .modal-close {
      position: absolute;
      top: 1rem;
      right: 1rem;
      background: none;
      border: none;
      font-size: 1.5rem;
      cursor: pointer;
      color: #666;
    }

    .modal-close:hover {
      color: var(--ufv-dark);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>
        <i class="fas fa-sitemap"></i>
        UFV Directory
      </h1>
      <p>Explore departments and connect with UFV staff members</p>
    </div>

    <div class="controls">
      <div class="department-selector">
        <label for="departmentDropdown" class="sr-only">Select Department</label>
        <select id="departmentDropdown">
          <option value="">Loading departments...</option>
        </select>
        <button id="backToDashboard" class="back-button">
          <i class="fas fa-arrow-left"></i>
          Back to Dashboard
        </button>
      </div>
      <div class="search-box">
        <input type="text" id="searchInput" placeholder="Search staff members...">
      </div>
    </div>

    <div id="staffList" class="staff-grid">
      <div class="loading">
        <i class="fas fa-circle-notch fa-spin"></i>
        <p>Please select a department to view staff information.</p>
      </div>
    </div>
  </div>

  <!-- Staff Detail Modal -->
  <div id="staffModal" class="modal">
    <div class="modal-content">
      <button class="modal-close">&times;</button>
      <div class="modal-header">
        <h2>Staff Details</h2>
      </div>
      <div class="modal-body" id="modalContent">
        <!-- Content will be populated dynamically -->
      </div>
    </div>
  </div>

  <script>
    document.getElementById('backToDashboard').addEventListener('click', () => {
      window.location.href = 'dashboard.html';
    });

    const apiKey = '805aab0eadcc67be6ec4e2ffdb48966a';
    const modal = document.getElementById('staffModal');
    const modalClose = document.querySelector('.modal-close');
    const searchInput = document.getElementById('searchInput');
    
    modalClose.onclick = () => {
      modal.style.display = 'none';
    };

    window.onclick = (event) => {
      if (event.target === modal) {
        modal.style.display = 'none';
      }
    };

    function showStaffDetail(staffData) {
      const modalContent = document.getElementById('modalContent');
      modalContent.innerHTML = `
        <h3>${staffData.name}</h3>
        <p><strong>Position:</strong> ${staffData.position}</p>
        <p><strong>Email:</strong> <a href="mailto:${staffData.email}">${staffData.email}</a></p>
        <p><strong>Department:</strong> ${document.getElementById('departmentDropdown').selectedOptions[0].text}</p>
      `;
      modal.style.display = 'block';
    }

    async function fetchDepartments() {
      const departmentDropdown = document.getElementById('departmentDropdown');
      departmentDropdown.disabled = true;

      try {
        const scraperApiUrl = `https://api.scraperapi.com?api_key=${apiKey}&url=${encodeURIComponent('https://www.ufv.ca/directory/')}`;
        const response = await fetch(scraperApiUrl);
        if (!response.ok) throw new Error('Network response was not ok');
        
        const html = await response.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const departmentOptions = doc.querySelectorAll('#strDepartment option');

        departmentDropdown.innerHTML = '<option value="">Select Department</option>';
        departmentOptions.forEach(option => {
          if (option.value !== '1') {
            const deptOption = document.createElement('option');
            deptOption.value = option.value;
            deptOption.textContent = option.textContent.trim();
            departmentDropdown.appendChild(deptOption);
          }
        });

        // Set user's department if available
        const currentUser = localStorage.getItem('currentUser');
        const users = JSON.parse(localStorage.getItem('users')) || {};
        if (currentUser && users[currentUser]?.profile?.department) {
          const userDepartment = users[currentUser].profile.department;
          for (let option of departmentDropdown.options) {
            if (option.textContent.trim() === userDepartment) {
              option.selected = true;
              fetchStaffList(option.value);
              break;
            }
          }
        }

        departmentDropdown.disabled = false;
      } catch (error) {
        console.error('Error fetching departments:', error);
        document.getElementById('staffList').innerHTML = `
          <div class="loading">
            <i class="fas fa-exclamation-circle"></i>
            <p>There was an error fetching the departments list. Please try again later.</p>
          </div>
        `;
      }
    }

    async function fetchStaffList(departmentValue) {
      const staffListDiv = document.getElementById('staffList');
      staffListDiv.innerHTML = `
        <div class="loading">
          <i class="fas fa-circle-notch fa-spin"></i>
          <p>Loading staff information, please wait...</p>
        </div>
      `;

      try {
        const targetUrl = `https://www.ufv.ca/directory/master-search.asp?btnSubmit=Search&strDepartment=${departmentValue}`;
        const scraperApiUrl = `https://api.scraperapi.com?api_key=${apiKey}&url=${encodeURIComponent(targetUrl)}`;
        const response = await fetch(scraperApiUrl);
        if (!response.ok) throw new Error('Network response was not ok');

        const html = await response.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const staffEntries = doc.querySelectorAll('.panel.panel-default.effect1.ufv-person');

        if (staffEntries.length === 0) {
          staffListDiv.innerHTML = `
            <div class="loading">
              <i class="fas fa-user-slash"></i>
              <p>No staff information available for the selected department.</p>
            </div>
          `;
        } else {
          staffListDiv.innerHTML = '';
          staffEntries.forEach(entry => {
            const name = entry.querySelector('.dir-name')?.textContent.trim() || 'Name not available';
            const position = entry.querySelector('.dir-title')?.textContent.trim() || 'Position not available';
            const email = entry.querySelector('a[href^="_email.asp?ID"]')?.textContent.trim() || 'Email not available';

            const staffCard = document.createElement('div');
            staffCard.className = 'staff-card';
            staffCard.innerHTML = `
              <h3>${name}</h3>
              <p>${position}</p>
              <a href="mailto:${email}" class="email">${email}</a>
            `;

            staffCard.addEventListener('click', () => {
              showStaffDetail({ name, position, email });
            });

            staffListDiv.appendChild(staffCard);
          });
        }
      } catch (error) {
        console.error('Error fetching staff list:', error);
        staffListDiv.innerHTML = `
          <div class="loading">
            <i class="fas fa-exclamation-circle"></i>
            <p>There was an error fetching the staff list. Please try again later.</p>
          </div>
        `;
      }
    }

   // Search functionality
   searchInput.addEventListener('input', (e) => {
      const searchTerm = e.target.value.toLowerCase();
      const staffCards = document.querySelectorAll('.staff-card');
      
      staffCards.forEach(card => {
        const name = card.querySelector('h3').textContent.toLowerCase();
        const position = card.querySelector('p').textContent.toLowerCase();
        const email = card.querySelector('.email').textContent.toLowerCase();
        
        if (name.includes(searchTerm) || 
            position.includes(searchTerm) || 
            email.includes(searchTerm)) {
          card.style.display = 'block';
        } else {
          card.style.display = 'none';
        }
      });

      // Show a message if no results are found
      const visibleCards = document.querySelectorAll('.staff-card[style="display: block"]');
      const staffListDiv = document.getElementById('staffList');
      
      if (visibleCards.length === 0 && searchTerm !== '') {
        const noResults = document.querySelector('.no-results');
        if (!noResults) {
          staffListDiv.insertAdjacentHTML('beforeend', `
            <div class="loading no-results">
              <i class="fas fa-search"></i>
              <p>No staff members found matching "${searchTerm}"</p>
            </div>
          `);
        }
      } else {
        const noResults = document.querySelector('.no-results');
        if (noResults) {
          noResults.remove();
        }
      }
    });

    // Initialize the department dropdown
    fetchDepartments();

    // Add event listener for department selection
    document.getElementById('departmentDropdown').addEventListener('change', (e) => {
      if (e.target.value) {
        fetchStaffList(e.target.value);
        // Clear search input when changing departments
        searchInput.value = '';
      }
    });
  </script>
</body>
</html>