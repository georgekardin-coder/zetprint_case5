let currentUser = null;

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
  const savedUser = localStorage.getItem('currentUser');
  if (savedUser) {
    currentUser = savedUser;
    showUserInfo();
    loadUserSelector();
    loadMyTrips();
    loadOtherTrips();
  }
});

// Вход / регистрация
function login() {
  const username = document.getElementById('username').value.trim();
  if (!username) {
    alert('Пожалуйста, введите имя.');
    return;
  }

  currentUser = username;
  localStorage.setItem('currentUser', username);

  // Инициализация данных пользователя, если отсутствуют
  if (!localStorage.getItem(`user_${username}_trips`)) {
    localStorage.setItem(`user_${username}_trips`, JSON.stringify([]));
  }

  showUserInfo();
  loadUserSelector();
  loadMyTrips();
  loadOtherTrips();
}

// Выход
function logout() {
  currentUser = null;
  localStorage.removeItem('currentUser');
  document.getElementById('user-info').style.display = 'none';
  document.getElementById('login-form').style.display = 'block';
  document.getElementById('create-trip').style.display = 'none';
  document.getElementById('my-trips').style.display = 'none';
  document.getElementById('other-trips').style.display = 'none';
}

// Отображение информации о пользователе
function showUserInfo() {
  document.getElementById('current-user').textContent = currentUser;
  document.getElementById('user-info').style.display = 'block';
  document.getElementById('login-form').style.display = 'none';
  document.getElementById('create-trip').style.display = 'block';
  document.getElementById('my-trips').style.display = 'block';
  document.getElementById('other-trips').style.display = 'block';
}

// Получение геопозиции
function getLocation() {
  if (!navigator.geolocation) {
    alert('Ваш браузер не поддерживает геолокацию.');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      document.getElementById('trip-lat').value = lat;
      document.getElementById('trip-lng').value = lng;
      document.getElementById('location-display').textContent = `Широта: ${lat.toFixed(6)} | Долгота: ${lng.toFixed(6)}`;
    },
    (error) => {
      console.error('Ошибка геолокации:', error);
      alert('Не удалось определить местоположение. Проверьте настройки браузера.');
    }
  );
}

// Создание нового путешествия
function createTrip() {
  if (!currentUser) {
    alert('Сначала войдите в систему.');
    return;
  }

  const title = document.getElementById('trip-title').value.trim();
  const description = document.getElementById('trip-description').value.trim();
  const lat = document.getElementById('trip-lat').value;
  const lng = document.getElementById('trip-lng').value;
  const photoInput = document.getElementById('trip-photo');
  const safety = parseInt(document.getElementById('safety-rating').value);
  const transport = parseInt(document.getElementById('transport-rating').value);
  const crowd = parseInt(document.getElementById('crowd-rating').value);

  if (!title) {
    alert('Укажите название путешествия.');
    return;
  }

  if (!lat || !lng) {
    alert('Определите местоположение перед сохранением.');
    return;
  }

  let photoData = null;
  if (photoInput.files && photoInput.files[0]) {
    const reader = new FileReader();
    reader.onload = function(e) {
      photoData = e.target.result;
      saveTrip(title, description, lat, lng, photoData, safety, transport, crowd);
    };
    reader.readAsDataURL(photoInput.files[0]);
  } else {
    saveTrip(title, description, lat, lng, photoData, safety, transport, crowd);
  }
}

// Сохранение путешествия (вызывается после загрузки фото, если есть)
function saveTrip(title, description, lat, lng, photoData, safety, transport, crowd) {
  const trip = {
    id: Date.now().toString(),
    title: title,
    description: description,
    location: { lat: parseFloat(lat), lng: parseFloat(lng) },
    photo: photoData,
    ratings: {
      safety: safety,
      transport: transport,
      crowd: crowd
    },
    createdAt: new Date().toLocaleString('ru-RU')
  };

  const trips = JSON.parse(localStorage.getItem(`user_${currentUser}_trips`) || '[]');
  trips.push(trip);
  localStorage.setItem(`user_${currentUser}_trips`, JSON.stringify(trips));

  alert('Путешествие сохранено!');
  loadMyTrips();
  loadOtherTrips();

  // Сброс формы
  document.getElementById('trip-title').value = '';
  document.getElementById('trip-description').value = '';
  document.getElementById('trip-lat').value = '';
  document.getElementById('trip-lng').value = '';
  document.getElementById('location-display').textContent = 'Широта: — | Долгота: —';
  document.getElementById('trip-photo').value = '';
  document.getElementById('safety-rating').value = '5';
  document.getElementById('transport-rating').value = '5';
  document.getElementById('crowd-rating').value = '5';
}

// Загрузка списка пользователей для выбора
function loadUserSelector() {
  const selector = document.getElementById('user-selector');
  const allKeys = Object.keys(localStorage);
  const users = [...new Set(allKeys
    .filter(key => key.startsWith('user_') && key.endsWith('_trips'))
    .map(key => key.replace('user_', '').replace('_trips', ''))
  )].filter(u => u !== currentUser);

  selector.innerHTML = '<option value="">Выберите пользователя</option>' + users.map(user => 
    `<option value="${user}">${user}</option>`
  ).join('');
}

// Загрузка моих путешествий
function loadMyTrips() {
  if (!currentUser) return;

  const trips = JSON.parse(localStorage.getItem(`user_${currentUser}_trips`) || '[]');
  const container = document.getElementById('my-trips-list');

  container.innerHTML = trips.length ? trips.map(trip => `
    <div class="trip-card">
      <h3>${trip.title}</h3>
      <div class="trip-meta">Дата: ${trip.createdAt}</div>
      <div class="trip-meta">📍 Координаты: ${trip.location.lat.toFixed(6)}, ${trip.location.lng.toFixed(6)}</div>
      <div class="trip-meta">Описание: ${trip.description || '—'}</div>
      ${trip.photo ? `<img src="${trip.photo}" alt="Фото" class="trip-photo">` : ''}
      <div>
        <span class="rating-badge ${trip.ratings.safety <= 2 ? 'low' : trip.ratings.safety <= 3 ? 'medium' : ''}">Безопасность: ${trip.ratings.safety}/5</span>
        <span class="rating-badge ${trip.ratings.transport <= 2 ? 'low' : trip.ratings.transport <= 3 ? 'medium' : ''}">Транспорт: ${trip.ratings.transport}/5</span>
        <span class="rating-badge ${trip.ratings.crowd <= 2 ? 'low' : trip.ratings.crowd <= 3 ? 'medium' : ''}">Людность: ${trip.ratings.crowd}/5</span>
      </div>
    </div>
  `).join('') : '<p>У вас пока нет записей путешествий. Создайте первую!</p>';
}

// Загрузка путешествий других пользователей
function loadOtherTrips() {
  const selectedUser = document.getElementById('user-selector').value;
  const container = document.getElementById('other-trips-list');

  if (!selectedUser) {
    container.innerHTML = '<p>Выберите пользователя, чтобы увидеть его путешествия.</p>';
    return;
  }

  const trips = JSON.parse(localStorage.getItem(`user_${selectedUser}_trips`) || '[]');
  container.innerHTML = trips.length ? trips.map(trip => `
    <div class="trip-card">
      <h3>${trip.title}</h3>
      <div class="trip-meta">Автор: ${selectedUser}</div>
      <div class="trip-meta">Дата: ${trip.createdAt}</div>
      <div class="trip-meta">📍 Координаты: ${trip.location.lat.toFixed(6)}, ${trip.location.lng.toFixed(6)}</div>
      <div class="trip-meta">Описание: ${trip.description || '—'}</div>
      ${trip.photo ? `<img src="${trip.photo}" alt="Фото" class="trip-photo">` : ''}
      <div>
        <span class="rating-badge ${trip.ratings.safety <= 2 ? 'low' : trip.ratings.safety <= 3 ? 'medium' : ''}">Безопасность: ${trip.ratings.safety}/5</span>
        <span class="rating-badge ${trip.ratings.transport <= 2 ? 'low' : trip.ratings.transport <= 3 ? 'medium' : ''}">Транспорт: ${trip.ratings.transport}/5</span>
        <span class="rating-badge ${trip.ratings.crowd <= 2 ? 'low' : trip.ratings.crowd <= 3 ? 'medium' : ''}">Людность: ${trip.ratings.crowd}/5</span>
      </div>
    </div>
  `).join('') : `<p>У пользователя ${selectedUser} пока нет записей путешествий.</p>`;
}