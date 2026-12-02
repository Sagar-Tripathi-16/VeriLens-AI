import React from 'react';
import { AlertCircle } from 'lucide-react';
export function ErrorText({ error }) { return error ? <div role="alert" className="error"><AlertCircle size={17}/>{error}</div> : null; }
