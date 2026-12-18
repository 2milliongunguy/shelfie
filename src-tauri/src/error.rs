use std::fmt;

use serde::Serialize;

pub type AppResult<T> = Result<T, AppError>;

#[derive(Debug, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum AppError {
    Invalid {
        field: Option<String>,
        message: String,
    },
    NotFound {
        message: String,
    },
    Conflict {
        message: String,
    },
    Io {
        message: String,
    },
    Platform {
        message: String,
    },
}

impl AppError {
    pub fn invalid(field: &str, message: impl Into<String>) -> Self {
        Self::Invalid {
            field: Some(field.to_owned()),
            message: message.into(),
        }
    }

    pub fn io(context: &str, err: std::io::Error) -> Self {
        Self::Io {
            message: format!("{context}: {err}"),
        }
    }

    pub fn platform(err: impl fmt::Display) -> Self {
        Self::Platform {
            message: err.to_string(),
        }
    }
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Invalid { message, .. }
            | Self::NotFound { message }
            | Self::Conflict { message }
            | Self::Io { message }
            | Self::Platform { message } => f.write_str(message),
        }
    }
}

impl std::error::Error for AppError {}
