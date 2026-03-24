# Bisca - DAD Project

## Setup

### 1. Clone the repo
```bash
git clone https://github.com/SumiyoshiTech/DAD_Project_App_Bisca
cd Projeto_DAD_2025
```

### 2. API

Setup Laravel
```bash
cd api

# install dependencies
composer install

# Overwrite current database by migrating and seeding (deleting the older one in the process)
php artisan migrate:fresh --seed
```


Start Laravel server
```bash
cd api

php artisan serve
```

### 3. Frontend

Install dependencies
```bash
cd frontend

npm install
```

Run frontend server
```bash
npm run dev
```

### 4. Websockets

Install dependencies
```bash
cd websockets

npm install
```

Run websocket server
```bash
npm run dev
```

