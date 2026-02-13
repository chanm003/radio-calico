import os
import sqlite3
from flask import Flask, request, jsonify, g
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.config['DATABASE'] = 'database.sqlite'

# Database helper functions
def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(app.config['DATABASE'])
        db.row_factory = sqlite3.Row
    return db

@app.teardown_appcontext
def close_connection(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def init_db():
    with app.app_context():
        db = get_db()
        db.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        db.commit()
        print('Database initialized successfully')

# Routes
@app.route('/')
def home():
    return '''
    <!DOCTYPE html>
    <html>
    <head>
        <title>Radio Calico</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            h1 { color: #333; }
            .info { background: #f0f0f0; padding: 20px; border-radius: 5px; }
        </style>
    </head>
    <body>
        <h1>Welcome to Radio Calico</h1>
        <div class="info">
            <p>Server is running successfully!</p>
            <p>Database: SQLite</p>
            <p>Framework: Flask</p>
        </div>
    </body>
    </html>
    '''

@app.route('/api/status')
def status():
    from datetime import datetime
    return jsonify({
        'status': 'running',
        'database': 'connected',
        'timestamp': datetime.utcnow().isoformat()
    })

# User API endpoints
@app.route('/api/users', methods=['POST'])
def create_user():
    data = request.get_json()

    if not data or not data.get('name') or not data.get('email'):
        return jsonify({'error': 'Name and email are required'}), 400

    name = data['name']
    email = data['email']

    try:
        db = get_db()
        cursor = db.execute('INSERT INTO users (name, email) VALUES (?, ?)', (name, email))
        db.commit()

        return jsonify({
            'id': cursor.lastrowid,
            'name': name,
            'email': email
        }), 201
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Email already exists'}), 409
    except Exception as e:
        return jsonify({'error': 'Failed to create user'}), 500

@app.route('/api/users', methods=['GET'])
def get_users():
    try:
        db = get_db()
        cursor = db.execute('SELECT id, name, email, created_at FROM users')
        users = [dict(row) for row in cursor.fetchall()]
        return jsonify(users)
    except Exception as e:
        return jsonify({'error': 'Failed to retrieve users'}), 500

@app.route('/api/users/<int:user_id>', methods=['GET'])
def get_user(user_id):
    try:
        db = get_db()
        cursor = db.execute('SELECT id, name, email, created_at FROM users WHERE id = ?', (user_id,))
        user = cursor.fetchone()

        if user is None:
            return jsonify({'error': 'User not found'}), 404

        return jsonify(dict(user))
    except Exception as e:
        return jsonify({'error': 'Failed to retrieve user'}), 500

if __name__ == '__main__':
    init_db()
    port = int(os.getenv('PORT', 3000))
    app.run(host='0.0.0.0', port=port, debug=True)
