import React from 'react';
import { Navigate } from 'react-router-dom';
import { session } from '../store';
export function Guard({ ready, user, children }) { return !ready ? <p role="status">Checking session…</p> : user ? children : <Navigate to="/login" replace/>; }
