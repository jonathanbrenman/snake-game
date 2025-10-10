const gulp = require('gulp');
const uglify = require('gulp-uglify');
const cleanCSS = require('gulp-clean-css');
const { minify: htmlMinifierTerser } = require('html-minifier-terser');
const javascriptObfuscator = require('gulp-javascript-obfuscator');
const rename = require('gulp-rename');
const sourcemaps = require('gulp-sourcemaps');
const browserSync = require('browser-sync').create();
const { rimraf } = require('rimraf');
const replace = require('gulp-replace');
const esbuild = require('gulp-esbuild');
const gzip = require('gulp-gzip');
const brotli = require('gulp-brotli');
const terser = require('gulp-terser');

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

// Bundle JS into a single minified file
gulp.task('js-bundle', () => {
    return gulp.src('src/js/main.js')
        .pipe(esbuild({
            bundle: true,
            minify: true,
            sourcemap: false,
            platform: 'browser',
            target: ['es2018'],
            format: 'iife',
            legalComments: 'none',
            outfile: 'bundle.min.js'
        }))
        .pipe(terser({
            compress: true,
            mangle: true,
            ecma: 2018,
            format: {
                comments: false,
                // ensure no pretty-printing; keep as a single line
                beautify: false,
                semicolons: true
            }
        }))
        .pipe(gulp.dest('dist/js'))
        .pipe(browserSync.stream());
});

// Minify CSS
gulp.task('css', () => {
    return gulp.src(paths.css)
        .pipe(sourcemaps.init())
    .pipe(cleanCSS({ level: 2 }))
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
        .pipe(replace('src="js/main.js"', 'src="js/bundle.min.js"'))
        .pipe(replace('type="module"', ''))
        .pipe(require('through2').obj(async function (file, _, cb) {
            try {
                const minified = await htmlMinifierTerser(String(file.contents), {
                    collapseWhitespace: true,
                    removeComments: true,
                    minifyJS: true,
                    minifyCSS: true
                });
                file.contents = Buffer.from(minified);
                this.push(file);
                cb();
            } catch (err) {
                cb(err);
            }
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
    gulp.watch(paths.js, gulp.series('js-bundle'));
    gulp.watch(paths.css, gulp.series('css'));
    gulp.watch(paths.html, gulp.series('html'));
    gulp.watch(paths.assets, gulp.series('assets'));
});

// Compress built assets
gulp.task('compress:gzip', () => {
    return gulp.src('dist/**/*.{html,css,js,svg,xml,json,txt}')
        .pipe(gzip({ gzipOptions: { level: 9 } }))
        .pipe(gulp.dest('dist'));
});

gulp.task('compress:brotli', () => {
    return gulp.src('dist/**/*.{html,css,js,svg,xml,json,txt}')
        .pipe(brotli.compress({ quality: 11, extension: 'br' }))
        .pipe(gulp.dest('dist'));
});

gulp.task('compress', gulp.parallel('compress:gzip', 'compress:brotli'));

// Build task
gulp.task('build', gulp.series('clean', gulp.parallel('js-bundle', 'css', 'html', 'assets'), 'compress'));

// Serve task (build, watch and start server)
gulp.task('serve', gulp.series('build', gulp.parallel('watch', 'browser-sync')));

// Default task
gulp.task('default', gulp.series('serve'));