# Imagen estándar de Node
FROM node:18

# Crear el directorio
WORKDIR /app

# Primero las dependencias
COPY package*.json ./
RUN npm install --production

# Ahora el resto del código
COPY . .

# Aseguramos que el path sea el correcto
ENV PORT=10000
ENV DATABASE_PATH=/app/inventario.db
ENV NODE_ENV=production

EXPOSE 10000

# Usamos npm start que es más flexible
CMD ["npm", "start"]
