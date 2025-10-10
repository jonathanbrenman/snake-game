const gulp = require('gulp');
const uglify = require('gulp-uglify');
const cssnano = require('gulp-cssnano');
const htmlmin = require('gulp-htmlmin');
const javascriptObfuscator = require('gulp-javascript-obfuscator');
const rename = require('gulp-rename');
const sourcemaps = require('gulp-sourcemaps');
const browserSync = require('browser-sync').create();
const { rimraf } = require('rimraf');
const replace = require('gulp-replace');

// Source paths
const paths = {
    html: 'src/index.html',
    css: 'src/css/**/*.css',
    js: 'src/js/**/*.js',
    assets: 'src/assets/**/*',
    dist: 'dist'
};

// Clean dist directory
gulp.task('clean', async () => {
    try {
        await rimraf('./dist', { glob: false });
        return Promise.resolve();
    } catch (err) {
        return Promise.reject(err);
    }
});

// Copy JS modules to dist (no minification for ES6 modules)
gulp.task('js-modules', () => {
    return gulp.src(paths.js)
        .pipe(sourcemaps.init())
        // Obfuscate JS modules in-place (keep original filenames so imports still resolve)
        .pipe(javascriptObfuscator({
            compact: true,
            controlFlowFlattening: false,
            deadCodeInjection: false,
            rotateStringArray: true,
            stringArray: true,
            stringArrayEncoding: ['rc4'],
            stringArrayThreshold: 0.75
        }))
        .pipe(sourcemaps.write('./'))
        .pipe(gulp.dest('dist/js'))
        .pipe(browserSync.stream());
});

// Minify CSS
gulp.task('css', () => {
    return gulp.src(paths.css)
        .pipe(sourcemaps.init())
        .pipe(cssnano())
        .pipe(rename({ suffix: '.min' }))
        .pipe(sourcemaps.write('./'))
        .pipe(gulp.dest('dist/css'))
        .pipe(browserSync.stream());
});

// Minify HTML and update asset paths
gulp.task('html', () => {
    return gulp.src(paths.html)
        // Update paths to minified files
        .pipe(replace('href="style.css"', 'href="css/style.min.css"'))
        .pipe(replace('href="css/style.css"', 'href="css/style.min.css"'))
        .pipe(htmlmin({
            collapseWhitespace: true,
            removeComments: true,
            minifyJS: false,
            minifyCSS: true
        }))
        .pipe(gulp.dest('dist'))
        .pipe(browserSync.stream());
});

// Copy static assets (favicons, images, etc.)
gulp.task('assets', () => {
    return gulp.src(paths.assets, { encoding: false })
        .pipe(gulp.dest('dist/assets'))
        .pipe(browserSync.stream());
});

// Initialize BrowserSync
gulp.task('browser-sync', () => {
    browserSync.init({
        server: {
            baseDir: './dist'
        },
        port: 3000,
        open: true,
        notify: false
    });
});

// Watch files for changes and reload browser
gulp.task('watch', () => {
    gulp.watch(paths.js, gulp.series('js-modules'));
    gulp.watch(paths.css, gulp.series('css'));
    gulp.watch(paths.html, gulp.series('html'));
    gulp.watch(paths.assets, gulp.series('assets'));
});

// Build task
gulp.task('build', gulp.series('clean', gulp.parallel('js-modules', 'css', 'html', 'assets')));

// Serve task (build, watch and start server)
gulp.task('serve', gulp.series('build', gulp.parallel('watch', 'browser-sync')));

// Default task
gulp.task('default', gulp.series('build', 'watch'));