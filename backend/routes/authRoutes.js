import express from 'express';
import { signup, login, editUser, getMe } from '../controllers/authControllers.js';
// GOOGLE-AUTH-DISABLED (temporary) import { signup, login, editUser, getMe, continueWithGoogle } from '../controllers/authControllers.js';
import { verifyToken } from '../utils/verifyToken.js';

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
// GOOGLE-AUTH-DISABLED (temporary) router.post("/continue-with-google", continueWithGoogle);
router.put('/edit-user', verifyToken, editUser);
router.get('/get-me', verifyToken, getMe);
// comment for deployment

export default router;